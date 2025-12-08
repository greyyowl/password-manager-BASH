import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, AlertCircle, Loader2, Check, X } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { cryptoService } from '../../lib/crypto';
import toast from 'react-hot-toast';
import clsx from 'clsx';

interface RegisterForm {
  email: string;
  masterPassword: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export default function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const navigate = useNavigate();
  const { register: registerUser, isLoading, error, clearError } = useAuthStore();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterForm>();

  const password = watch('masterPassword', '');
  const strength = password ? cryptoService.calculateStrength(password) : null;

  const requirements = [
    { met: password.length >= 12, text: 'At least 12 characters' },
    { met: /[a-z]/.test(password), text: 'One lowercase letter' },
    { met: /[A-Z]/.test(password), text: 'One uppercase letter' },
    { met: /[0-9]/.test(password), text: 'One number' },
    { met: /[^a-zA-Z0-9]/.test(password), text: 'One special character' },
  ];

  const onSubmit = async (data: RegisterForm) => {
    clearError();
    try {
      await registerUser(data.email, data.masterPassword);
      toast.success('Account created successfully!');
      navigate('/vault');
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Registration failed');
    }
  };

  const getStrengthColor = () => {
    if (!strength) return 'bg-gray-200';
    switch (strength.level) {
      case 'very_weak':
        return 'bg-red-500';
      case 'weak':
        return 'bg-orange-500';
      case 'fair':
        return 'bg-yellow-500';
      case 'strong':
        return 'bg-green-500';
      case 'very_strong':
        return 'bg-emerald-500';
    }
  };

  const getStrengthWidth = () => {
    if (!strength) return '0%';
    return `${strength.score}%`;
  };

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight">Create your account</h2>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
          Sign in
        </Link>
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-6">
        {error && (
          <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}

        <div>
          <label htmlFor="email" className="block text-sm font-medium">
            Email address
          </label>
          <input
            {...register('email', {
              required: 'Email is required',
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: 'Invalid email address',
              },
            })}
            type="email"
            autoComplete="email"
            className="input mt-1"
            placeholder="you@example.com"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="masterPassword" className="block text-sm font-medium">
            Master Password
          </label>
          <div className="relative mt-1">
            <input
              {...register('masterPassword', {
                required: 'Master password is required',
                minLength: {
                  value: 12,
                  message: 'Password must be at least 12 characters',
                },
                validate: (value) => {
                  const s = cryptoService.calculateStrength(value);
                  if (s.score < 40) return 'Password is too weak';
                  return true;
                },
              })}
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="input pr-10"
              placeholder="Create a strong master password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Password strength meter */}
          {password && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Password strength</span>
                <span
                  className={clsx(
                    'font-medium capitalize',
                    strength?.level === 'very_weak' && 'text-red-500',
                    strength?.level === 'weak' && 'text-orange-500',
                    strength?.level === 'fair' && 'text-yellow-500',
                    strength?.level === 'strong' && 'text-green-500',
                    strength?.level === 'very_strong' && 'text-emerald-500'
                  )}
                >
                  {strength?.level.replace('_', ' ')}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
                <div
                  className={clsx('h-full rounded-full transition-all duration-300', getStrengthColor())}
                  style={{ width: getStrengthWidth() }}
                />
              </div>
            </div>
          )}

          {/* Password requirements */}
          <div className="mt-3 space-y-1">
            {requirements.map((req, index) => (
              <div
                key={index}
                className={clsx(
                  'flex items-center gap-2 text-xs',
                  req.met ? 'text-green-600 dark:text-green-400' : 'text-gray-500'
                )}
              >
                {req.met ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                {req.text}
              </div>
            ))}
          </div>

          {errors.masterPassword && (
            <p className="mt-1 text-sm text-red-600">{errors.masterPassword.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium">
            Confirm Master Password
          </label>
          <div className="relative mt-1">
            <input
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (value) => value === password || 'Passwords do not match',
              })}
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="input pr-10"
              placeholder="Confirm your master password"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message}</p>
          )}
        </div>

        <div className="flex items-start">
          <input
            {...register('acceptTerms', {
              required: 'You must accept the terms',
            })}
            id="acceptTerms"
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <label htmlFor="acceptTerms" className="ml-2 text-sm text-gray-700 dark:text-gray-300">
            I agree to the{' '}
            <a href="#" className="text-primary-600 hover:text-primary-500">
              Terms of Service
            </a>{' '}
            and{' '}
            <a href="#" className="text-primary-600 hover:text-primary-500">
              Privacy Policy
            </a>
          </label>
        </div>
        {errors.acceptTerms && (
          <p className="text-sm text-red-600">{errors.acceptTerms.message}</p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary w-full py-2.5"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating account...
            </>
          ) : (
            'Create Account'
          )}
        </button>
      </form>

      <div className="mt-6 rounded-lg bg-amber-50 p-4 dark:bg-amber-900/20">
        <p className="text-sm text-amber-800 dark:text-amber-200">
          <strong>Important:</strong> Your master password cannot be recovered. Make sure to remember it
          or store it in a safe place. We use zero-knowledge encryption, which means we cannot access
          your password or reset it.
        </p>
      </div>
    </div>
  );
}
