import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import toast from 'react-hot-toast';

interface LoginForm {
  email: string;
  masterPassword: string;
  twoFactorCode?: string;
}

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const navigate = useNavigate();
  const { login, isLoading, error, clearError } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    clearError();
    try {
      await login(data.email, data.masterPassword, data.twoFactorCode);
      toast.success('Welcome back!');
      navigate('/vault');
    } catch (err: any) {
      if (err.response?.data?.error?.code === 'TWO_FACTOR_REQUIRED') {
        setRequires2FA(true);
        toast('Please enter your 2FA code', { icon: '🔐' });
      } else {
        toast.error(err.response?.data?.error?.message || 'Login failed');
      }
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
        Don't have an account?{' '}
        <Link to="/register" className="font-medium text-primary-600 hover:text-primary-500">
          Sign up for free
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
                  value: 8,
                  message: 'Password must be at least 8 characters',
                },
              })}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className="input pr-10"
              placeholder="Enter your master password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.masterPassword && (
            <p className="mt-1 text-sm text-red-600">{errors.masterPassword.message}</p>
          )}
        </div>

        {requires2FA && (
          <div>
            <label htmlFor="twoFactorCode" className="block text-sm font-medium">
              Two-Factor Code
            </label>
            <input
              {...register('twoFactorCode', {
                required: requires2FA ? '2FA code is required' : false,
                pattern: {
                  value: /^\d{6}$/,
                  message: 'Code must be 6 digits',
                },
              })}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="input mt-1"
              placeholder="Enter 6-digit code"
              maxLength={6}
            />
            {errors.twoFactorCode && (
              <p className="mt-1 text-sm text-red-600">{errors.twoFactorCode.message}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              id="remember"
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <label htmlFor="remember" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
              Remember this device
            </label>
          </div>

          <Link
            to="/forgot-password"
            className="text-sm font-medium text-primary-600 hover:text-primary-500"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="btn-primary w-full py-2.5"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Unlocking vault...
            </>
          ) : (
            'Unlock Vault'
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-xs text-gray-500 dark:text-gray-400">
        Your master password is never sent to our servers.
        <br />
        All encryption happens locally on your device.
      </p>
    </div>
  );
}
