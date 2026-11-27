import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import Modal from '../common/Modal';

const ROLES = ['Admin', 'Faculty', 'Lab Staff', 'Student'];
const DEPARTMENTS = ['CSE', 'ECE', 'MECH', 'EEE', 'IT Cell'];
const STATUSES = ['Active', 'Pending', 'Inactive'];

/**
 * Add / Edit User modal with React Hook Form validation matching Stitch form styling.
 */
export default function UserFormModal({ isOpen, onClose, onSubmit, initialUser = null }) {
  const isEditing = Boolean(initialUser);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: '',
      email: '',
      role: 'Faculty',
      department: 'CSE',
      status: 'Active',
      assignedAssets: 0,
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset(
        initialUser
          ? {
              name: initialUser.name,
              email: initialUser.email,
              role: initialUser.role,
              department: initialUser.department,
              status: initialUser.status,
              assignedAssets: initialUser.assignedAssets ?? 0,
            }
          : {
              name: '',
              email: '',
              role: 'Faculty',
              department: 'CSE',
              status: 'Active',
              assignedAssets: 0,
            }
      );
    }
  }, [isOpen, initialUser, reset]);

  const inputCls =
    'w-full px-3 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-body-sm font-body text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-2 focus:ring-light-primary focus:border-light-primary';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit User — ${initialUser.id}` : 'Add New User'}
      subtitle={
        isEditing
          ? 'Update user role, department assignment, and account status.'
          : 'Create a new campus account with role-based permissions.'
      }
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container transition-colors"
          >
            <span className="font-label text-label-md">Cancel</span>
          </button>
          <button
            type="submit"
            form="user-form"
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary/90 transition-colors"
          >
            <span className="font-label text-label-md">
              {isEditing ? 'Save Changes' : 'Create User'}
            </span>
          </button>
        </>
      }
    >
      <form
        id="user-form"
        noValidate
        onSubmit={handleSubmit((data) =>
          onSubmit({
            ...data,
            assignedAssets: Number(data.assignedAssets) || 0,
          })
        )}
        className="flex flex-col gap-4"
      >
        <div>
          <label htmlFor="user-name" className="block font-label text-label-md text-light-on-surface mb-1.5">
            Full Name *
          </label>
          <input
            id="user-name"
            type="text"
            placeholder="e.g., Dr. Kavita Rao"
            className={inputCls}
            {...register('name', {
              required: 'Full name is required.',
              minLength: { value: 2, message: 'Name must be at least 2 characters.' },
            })}
          />
          {errors.name ? (
            <p role="alert" className="mt-1 font-body text-body-sm text-light-error">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="user-email" className="block font-label text-label-md text-light-on-surface mb-1.5">
            Campus Email *
          </label>
          <input
            id="user-email"
            type="email"
            placeholder="e.g., kavita.rao@smartcampus.edu"
            className={inputCls}
            {...register('email', {
              required: 'Email address is required.',
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Enter a valid email address.',
              },
            })}
          />
          {errors.email ? (
            <p role="alert" className="mt-1 font-body text-body-sm text-light-error">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="user-role" className="block font-label text-label-md text-light-on-surface mb-1.5">
              Role *
            </label>
            <select id="user-role" className={inputCls} {...register('role', { required: true })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="user-dept" className="block font-label text-label-md text-light-on-surface mb-1.5">
              Department *
            </label>
            <select
              id="user-dept"
              className={inputCls}
              {...register('department', { required: true })}
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="user-status" className="block font-label text-label-md text-light-on-surface mb-1.5">
              Account Status
            </label>
            <select id="user-status" className={inputCls} {...register('status')}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="user-assets" className="block font-label text-label-md text-light-on-surface mb-1.5">
              Assigned Assets
            </label>
            <input
              id="user-assets"
              type="number"
              min="0"
              className={inputCls}
              {...register('assignedAssets', { min: 0 })}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
