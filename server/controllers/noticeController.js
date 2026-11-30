import { Notice, NOTICE_STATUSES, NOTICE_PRIORITIES, NOTICE_CATEGORIES, NOTICE_AUDIENCES } from '../models/Notice.js';
import { DisplayScreen } from '../models/DisplayScreen.js';
import { Department } from '../models/Department.js';
import { ROLES } from '../config/rbac.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import {
  assertObjectId,
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
  resolveScopedDepartment,
  assertDepartmentAccess,
} from '../utils/queryHelpers.js';
import { validateNoticeDates } from '../validators/domainValidators.js';
import { emitToDepartment, emitToAll } from '../utils/socketEmitter.js';

export async function listNotices(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    // Role filtering: Students & Faculty only see Published & active notices
    const isStaffAdmin =
      req.user.role === ROLES.SUPER_ADMIN || req.user.role === ROLES.DEPARTMENT_ADMIN;

    if (!isStaffAdmin) {
      filter.status = 'Published';
      filter.publishDate = { $lte: new Date() };
      filter.expiryDate = { $gte: new Date() };
      // Can view All Campus or own department
      filter.$or = [{ department: null }, { department: req.user.department }];
      if (req.user.role === ROLES.STUDENT) {
        filter.audience = { $in: ['All', 'Students', 'Specific Department'] };
      } else if (req.user.role === ROLES.FACULTY) {
        filter.audience = { $in: ['All', 'Faculty', 'Specific Department'] };
      }
    } else if (req.user.role === ROLES.DEPARTMENT_ADMIN) {
      filter.$or = [{ department: null }, { department: req.user.department }];
      if (req.query.status) filter.status = req.query.status;
    } else {
      // Super Admin
      if (req.query.department) {
        if (req.query.department === 'all' || req.query.department === 'null') {
          filter.department = null;
        } else {
          assertObjectId(req.query.department, 'department');
          filter.department = req.query.department;
        }
      }
      if (req.query.status) filter.status = req.query.status;
    }

    if (req.query.category) filter.category = req.query.category;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.search) {
      const regex = new RegExp(escapeRegex(req.query.search), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const [notices, total] = await Promise.all([
      Notice.find(filter)
        .populate('department', 'code name building')
        .populate('createdBy', 'name email role')
        .sort({ pinned: -1, publishDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notice.countDocuments(filter),
    ]);

    return sendSuccess(res, {
      message: 'Notices fetched successfully',
      data: notices,
      meta: buildPaginationMeta({ page, limit, total }),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getNoticeById(req, res, next) {
  try {
    assertObjectId(req.params.id, 'notice ID');
    const notice = await Notice.findById(req.params.id)
      .populate('department', 'code name building')
      .populate('createdBy', 'name email role')
      .lean();

    if (!notice) {
      throw new ApiError(404, 'Notice not found');
    }

    if (req.user.role !== ROLES.SUPER_ADMIN && notice.department) {
      assertDepartmentAccess(req, notice.department?._id || notice.department);
    }

    return sendSuccess(res, {
      message: 'Notice fetched successfully',
      data: notice,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createNotice(req, res, next) {
  try {
    const { title, description, category, priority, status, audience, publishDate, expiryDate } =
      req.body;
    if (!title || !description || !publishDate || !expiryDate) {
      throw new ApiError(400, 'title, description, publishDate, and expiryDate are required');
    }

    const { publishDate: pDate, expiryDate: eDate } = validateNoticeDates(publishDate, expiryDate);

    let departmentId = null;
    if (req.user.role === ROLES.DEPARTMENT_ADMIN) {
      departmentId = req.user.department;
    } else if (req.user.role === ROLES.SUPER_ADMIN) {
      if (req.body.department) {
        assertObjectId(req.body.department, 'department');
        const dept = await Department.findById(req.body.department);
        if (!dept) throw new ApiError(400, 'Department does not exist');
        departmentId = dept._id;
      }
    } else {
      throw new ApiError(403, 'Unauthorized to publish campus notices');
    }

    const notice = await Notice.create({
      noticeCode: req.body.noticeCode ? String(req.body.noticeCode).trim().toUpperCase() : undefined,
      title: String(title).trim(),
      description: String(description).trim(),
      category: category && NOTICE_CATEGORIES.includes(category) ? category : 'General',
      priority: priority && NOTICE_PRIORITIES.includes(priority) ? priority : 'Normal',
      status: status && NOTICE_STATUSES.includes(status) ? status : 'Published',
      audience: audience && NOTICE_AUDIENCES.includes(audience) ? audience : 'All',
      department: departmentId,
      createdBy: req.user._id,
      publishDate: pDate,
      expiryDate: eDate,
      pinned: Boolean(req.body.pinned),
      attachmentUrl: req.body.attachmentUrl || '',
      attachmentName: req.body.attachmentName || '',
    });

    const populated = await Notice.findById(notice._id)
      .populate('department', 'code name building')
      .populate('createdBy', 'name email role')
      .lean();

    try {
      if (departmentId) emitToDepartment(departmentId, 'notice:created', populated);
      emitToAll('notice:created', populated);
    } catch {
      // Non-blocking
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Notice created successfully',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateNotice(req, res, next) {
  try {
    assertObjectId(req.params.id, 'notice ID');
    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      throw new ApiError(404, 'Notice not found');
    }

    if (notice.department) {
      assertDepartmentAccess(req, notice.department);
    } else if (req.user.role !== ROLES.SUPER_ADMIN) {
      throw new ApiError(403, 'Only Super Admin can edit All-Campus notices');
    }

    if (req.body.publishDate || req.body.expiryDate) {
      const pDate = req.body.publishDate || notice.publishDate;
      const eDate = req.body.expiryDate || notice.expiryDate;
      const valid = validateNoticeDates(pDate, eDate);
      notice.publishDate = valid.publishDate;
      notice.expiryDate = valid.expiryDate;
    }

    if (req.body.title) notice.title = String(req.body.title).trim();
    if (req.body.description) notice.description = String(req.body.description).trim();
    if (req.body.category && NOTICE_CATEGORIES.includes(req.body.category)) notice.category = req.body.category;
    if (req.body.priority && NOTICE_PRIORITIES.includes(req.body.priority)) notice.priority = req.body.priority;
    if (req.body.status && NOTICE_STATUSES.includes(req.body.status)) notice.status = req.body.status;
    if (req.body.audience && NOTICE_AUDIENCES.includes(req.body.audience)) notice.audience = req.body.audience;
    if (req.body.pinned !== undefined) notice.pinned = Boolean(req.body.pinned);
    if (req.body.attachmentUrl !== undefined) notice.attachmentUrl = req.body.attachmentUrl;
    if (req.body.attachmentName !== undefined) notice.attachmentName = req.body.attachmentName;

    await notice.save();

    const populated = await Notice.findById(notice._id)
      .populate('department', 'code name building')
      .populate('createdBy', 'name email role')
      .lean();

    try {
      if (notice.department) emitToDepartment(notice.department, 'notice:updated', populated);
      emitToAll('notice:updated', populated);
    } catch {
      // Non-blocking
    }

    return sendSuccess(res, {
      message: 'Notice updated successfully',
      data: populated,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteNotice(req, res, next) {
  try {
    assertObjectId(req.params.id, 'notice ID');
    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      throw new ApiError(404, 'Notice not found');
    }

    if (notice.department) {
      assertDepartmentAccess(req, notice.department);
    } else if (req.user.role !== ROLES.SUPER_ADMIN) {
      throw new ApiError(403, 'Only Super Admin can delete All-Campus notices');
    }

    // REQUIREMENT: "Deleted notices cannot remain in playlists."
    await DisplayScreen.updateMany(
      { 'playlist.noticeId': notice._id },
      { $pull: { playlist: { noticeId: notice._id } } }
    );

    await Notice.findByIdAndDelete(notice._id);

    try {
      emitToAll('notice:deleted', { id: notice._id });
    } catch {
      // Non-blocking
    }

    return sendSuccess(res, {
      message: 'Notice deleted and purged from all display screen playlists',
      data: { id: notice._id },
    });
  } catch (err) {
    return next(err);
  }
}
