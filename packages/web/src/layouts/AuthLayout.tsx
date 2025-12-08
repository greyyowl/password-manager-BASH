import { Shield } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen">
      {/* Left Side - Branding */}
      <div className="hidden w-1/2 bg-gradient-to-br from-primary-600 to-primary-800 lg:flex lg:flex-col lg:justify-between p-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
              <Shield className="h-7 w-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">VaultGuard</span>
          </div>
        </div>

        <div className="space-y-6">
          <h1 className="text-4xl font-bold text-white">
            Your passwords, <br />
            protected by design.
          </h1>
          <p className="text-lg text-primary-100">
            Zero-knowledge encryption ensures that only you can access your sensitive data.
            Not even we can see your passwords.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-6">
            <div className="rounded-lg bg-white/10 p-4">
              <div className="text-3xl font-bold text-white">256-bit</div>
              <div className="text-sm text-primary-200">AES Encryption</div>
            </div>
            <div className="rounded-lg bg-white/10 p-4">
              <div className="text-3xl font-bold text-white">Zero</div>
              <div className="text-sm text-primary-200">Knowledge Architecture</div>
            </div>
          </div>
        </div>

        <div className="text-sm text-primary-200">
          © 2024 VaultGuard. All rights reserved.
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex w-full flex-col justify-center px-8 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          {/* Mobile Logo */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-600">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-bold">VaultGuard</span>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
