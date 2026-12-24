"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { useSearchParams } from "next/navigation";
import { toast, Toaster } from "react-hot-toast";

type Tab = "login" | "register";

type LoginForm = {
  email: string;
  password: string;
  remember: boolean;
};

type RegisterForm = {
  name: string;
  email: string;
  phone: string;
  university: string;
  universityOther?: string;
  department: string;
  password: string;
  confirmPassword: string;
  agree: boolean;
};

export default function AuthTabs({ initialTab = "login" }: { initialTab?: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Toaster position="top-center" reverseOrder={false} />
      <div className="mx-auto max-w-3xl">
        {/* Tab Navigation */}
        <div className="mb-8 flex items-center justify-center">
          <div className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 p-1 shadow-lg">
            <div className="flex gap-1">
              <button
                className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  tab === "login" 
                    ? "bg-white text-blue-600 shadow-md" 
                    : "text-white hover:bg-white/20"
                }`}
                onClick={() => setTab("login")}
                aria-pressed={tab === "login"}
              >
                🔑 Login
              </button>
              <button
                className={`px-6 py-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  tab === "register" 
                    ? "bg-white text-blue-600 shadow-md" 
                    : "text-white hover:bg-white/20"
                }`}
                onClick={() => setTab("register")}
                aria-pressed={tab === "register"}
              >
                📝 Register
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {tab === "login" ? <LoginCard /> : <RegisterCard />}
        </div>
      </div>
    </div>
  );
}

function LoginCard() {
  const search = useSearchParams();
  const presetEmail = search.get("email") || "";
  const presetPassword = search.get("password") || "";
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const { register, handleSubmit, formState: { errors }, setValue } = useForm<LoginForm>({
    defaultValues: { email: presetEmail, password: presetPassword, remember: false },
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: data.email, password: data.password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Login failed');
      localStorage.setItem('token', json.token);
      localStorage.setItem('user', JSON.stringify(json.user));
      const role = json.user?.role;
      if (role === 'student') {
        window.location.href = '/dashboard';
      } else if (role === 'admin' || role === 'osto') {
        window.location.href = '/admin/review';
      } else {
        // Unknown role, redirect to home
        window.location.href = '/';
      }
    } catch (err: any) {
      toast.error(err.message || 'Login failed');
    }
  };

  return (
    <div className="rounded-2xl border-2 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-8 shadow-xl">
      <div className="text-center mb-6">
        <div className="text-4xl mb-3">🎓</div>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Student Login</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Welcome back! Please sign in to your account.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">📧 Email / Student ID</label>
          <input
            type="text"
            className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400"
            placeholder="Enter your email or student ID"
            {...register("email", { required: "Email or ID is required" })}
          />
          {errors.email && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">🔒 Password</label>
          <input
            type="password"
            className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400"
            placeholder="Enter your password"
            {...register("password", { required: "Password is required" })}
          />
          {errors.password && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.password.message}</p>}
        </div>

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
            <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" {...register("remember")} />
            Remember me
          </label>
          <button 
            type="button"
            onClick={() => setShowForgotPassword(true)}
            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
          >
            Forgot Password?
          </button>
        </div>

        <button type="submit" className="w-full rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 text-white py-3 text-sm font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105">
          🚀 Login to Dashboard
        </button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 px-3 text-gray-500 dark:text-gray-400">or</span>
          </div>
        </div>

        <button type="button" className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all duration-200 flex items-center justify-center gap-2">
          <span className="text-lg">📧</span> Login with Gmail
        </button>
      </form>
      
      {/* Forgot Password Modal */}
      {showForgotPassword && <ForgotPasswordModal onClose={() => setShowForgotPassword(false)} />}
    </div>
  );
}

function ForgotPasswordModal({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return toast.error("Please enter your email address");

    setIsSubmitting(true);
    try {
      const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const res = await fetch(`${API}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      
      if (!res.ok) throw new Error(json.error || 'Failed to send reset email');
      
      setIsSuccess(true);
      toast.success('Password reset instructions sent to your email');
      
      // For development, show the reset token in console
      if (json.resetToken) {
        console.log('Reset token for development:', json.resetToken);
        toast.success(`Development mode - Reset token: ${json.resetToken.substring(0, 8)}...`);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to send reset email');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md shadow-xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">
            {isSuccess ? '📧 Check Your Email' : '🔑 Reset Password'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
          >
            ×
          </button>
        </div>

        {isSuccess ? (
          <div className="text-center">
            <div className="text-6xl mb-4">✅</div>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              If an account with that email exists, we've sent password reset instructions to your email address.
            </p>
            <button
              onClick={onClose}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Enter your email address and we'll send you instructions to reset your password.
            </p>
            
            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">
                📧 Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400"
                placeholder="Enter your email address"
                required
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-2 px-4 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white py-2 px-4 rounded-lg transition-colors"
              >
                {isSubmitting ? 'Sending...' : 'Send Reset Link'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function RegisterCard() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>({
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      university: "",
      universityOther: "",
      department: "",
      password: "",
      confirmPassword: "",
      agree: false,
    },
  });

  const password = watch("password");

  const onSubmit = async (data: RegisterForm) => {
    if (!data.agree) return toast.error("You must agree to the Terms & Conditions");
    if (data.password !== data.confirmPassword) return toast.error("Passwords do not match");
    const universityName = data.university === "other" ? (data.universityOther || "").trim() : data.university;
    if (data.university === "other" && !universityName) return toast.error("Please enter your university name.");
    try {
      const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
      const payload: any = {
        name: data.name,
        email: data.email,
        password: data.password,
        phone: data.phone,
        role: 'student',
        universityName: universityName, // Send university name instead of ID
      };
      const res = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Registration failed');
      toast.success('Registration successful! Redirecting to dashboard...');
      localStorage.setItem('token', json.token);
      localStorage.setItem('user', JSON.stringify(json.user));
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1000);
    } catch (err: any) {
      toast.error(err.message || 'Registration failed');
    }
  };

  return (
    <div className="rounded-2xl border-2 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-8 shadow-xl">
      <div className="text-center mb-6">
        <div className="text-4xl mb-3">🎓</div>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Student Registration</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm mt-1">Create your account to start your internship journey.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="sm:col-span-2">
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">👤 Full Name</label>
          <input 
            type="text" 
            className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400" 
            placeholder="Enter your full name"
            {...register("name", { required: "Full name is required" })} 
          />
          {errors.name && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">📧 Email Address</label>
          <input 
            type="email" 
            className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400" 
            placeholder="Enter your email address"
            {...register("email", { 
              required: "Email is required",
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: "Please enter a valid email address"
              }
            })} 
          />
          {errors.email && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.email.message}</p>}
          <p className="mt-1 text-xs text-gray-500">Please use your institutional email address</p>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">📱 Phone Number</label>
          <input 
            type="tel" 
            className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400" 
            placeholder="Enter your phone number (e.g., +251912345678)"
            {...register("phone", { 
              required: "Phone number is required",
              pattern: {
                value: /^(\+251|0)[79]\d{8}$/,
                message: "Please enter a valid Ethiopian phone number"
              }
            })} 
          />
          {errors.phone && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.phone.message}</p>}
          <p className="mt-1 text-xs text-gray-500">Format: +251912345678 or 0912345678</p>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">🏛️ University</label>
          <select className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200" {...register("university", { required: "Select a university" })}>
            <option value="">Select Your University</option>
            <option value="Adama University">Adama University</option>
            <option value="Addis Ababa University">Addis Ababa University</option>
            <option value="Addis Ababa Science and Technology University">Addis Ababa Science and Technology University</option>
            <option value="Adigrat University">Adigrat University</option>
            <option value="Aksum University">Aksum University</option>
            <option value="Ambo University College">Ambo University College</option>
            <option value="Arba Minch University">Arba Minch University</option>
            <option value="Asosa University">Asosa University</option>
            <option value="Bahir Dar University">Bahir Dar University</option>
            <option value="Bule Hora University">Bule Hora University</option>
            <option value="Debre Birhan University">Debre Birhan University</option>
            <option value="Debre Markos University">Debre Markos University</option>
            <option value="Debre Tabor University">Debre Tabor University</option>
            <option value="Dilla University">Dilla University</option>
            <option value="Dire Dawa University">Dire Dawa University</option>
            <option value="Gonder University">Gonder University</option>
            <option value="Haramaya University">Haramaya University</option>
            <option value="Hawassa (Debub) University">Hawassa (Debub) University</option>
            <option value="Jijiga University">Jijiga University</option>
            <option value="Jimma University">Jimma University</option>
            <option value="Mada Walabu University">Mada Walabu University</option>
            <option value="Metu University">Metu University</option>
            <option value="Mizan Tepi University">Mizan Tepi University</option>
            <option value="Semera University">Semera University</option>
            <option value="Wachamo University">Wachamo University</option>
            <option value="Welkite University">Welkite University</option>
            <option value="Wolaita Sodo University">Wolaita Sodo University</option>
            <option value="Woldiya University">Woldiya University</option>
            <option value="Wollega University">Wollega University</option>
            <option value="Wollo University">Wollo University</option>
            <option value="other">Other (type below)</option>
          </select>
          {errors.university && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.university.message}</p>}
          {watch("university") === "other" && (
            <div className="mt-3">
              <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">🏛️ University Name (Other)</label>
              <input
                type="text"
                className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400"
                placeholder="Enter your university name"
                {...register("universityOther", {
                  validate: (v) => (watch("university") !== "other" || (v && v.trim().length >= 2)) || "Enter your university name",
                })}
              />
              {errors.universityOther && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.universityOther.message as string}</p>}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">🎓 Department</label>
          <input 
            type="text" 
            className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400" 
            placeholder="e.g. Computer Science, Engineering"
            {...register("department", { required: "Department is required" })} 
          />
          {errors.department && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.department.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">🔒 Password</label>
          <input 
            type="password" 
            className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400" 
            placeholder="Create a strong password"
            {...register("password", { 
              required: "Password is required",
              minLength: { 
                value: 8, 
                message: "Password must be at least 8 characters" 
              },
              validate: {
                hasUpperCase: (value) => /[A-Z]/.test(value) || "Password must contain at least one uppercase letter",
                hasLowerCase: (value) => /[a-z]/.test(value) || "Password must contain at least one lowercase letter",
                hasNumber: (value) => /\d/.test(value) || "Password must contain at least one number",
                hasSpecialChar: (value) => /[!@#$%^&*(),.?":{}|<>]/.test(value) || "Password must contain at least one special character"
              }
            })} 
          />
          {errors.password && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.password.message}</p>}
          <div className="mt-2 text-xs text-gray-500 space-y-1">
            <p>Password must contain:</p>
            <ul className="ml-4 space-y-0.5">
              <li className={`flex items-center gap-1 ${watch("password") && watch("password").length >= 8 ? 'text-green-600' : 'text-gray-400'}`}>
                <span>{watch("password") && watch("password").length >= 8 ? '✅' : '⭕'}</span>
                At least 8 characters
              </li>
              <li className={`flex items-center gap-1 ${watch("password") && /[A-Z]/.test(watch("password")) ? 'text-green-600' : 'text-gray-400'}`}>
                <span>{watch("password") && /[A-Z]/.test(watch("password")) ? '✅' : '⭕'}</span>
                One uppercase letter
              </li>
              <li className={`flex items-center gap-1 ${watch("password") && /[a-z]/.test(watch("password")) ? 'text-green-600' : 'text-gray-400'}`}>
                <span>{watch("password") && /[a-z]/.test(watch("password")) ? '✅' : '⭕'}</span>
                One lowercase letter
              </li>
              <li className={`flex items-center gap-1 ${watch("password") && /\d/.test(watch("password")) ? 'text-green-600' : 'text-gray-400'}`}>
                <span>{watch("password") && /\d/.test(watch("password")) ? '✅' : '⭕'}</span>
                One number
              </li>
              <li className={`flex items-center gap-1 ${watch("password") && /[!@#$%^&*(),.?":{}|<>]/.test(watch("password")) ? 'text-green-600' : 'text-gray-400'}`}>
                <span>{watch("password") && /[!@#$%^&*(),.?":{}|<>]/.test(watch("password")) ? '✅' : '⭕'}</span>
                One special character
              </li>
            </ul>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-gray-700 dark:text-gray-300">🔒 Confirm Password</label>
          <input 
            type="password" 
            className="w-full rounded-lg border-2 border-gray-200 dark:border-gray-600 px-4 py-3 text-sm bg-white dark:bg-gray-700 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 transition-all duration-200 placeholder-gray-400" 
            placeholder="Confirm your password"
            {...register("confirmPassword", { required: "Confirm your password", validate: (v) => v === password || "Passwords do not match" })} 
          />
          {errors.confirmPassword && <p className="mt-2 text-xs text-red-500 flex items-center gap-1"><span>⚠️</span>{errors.confirmPassword.message}</p>}
        </div>

        <div className="sm:col-span-2 flex items-start gap-3 text-sm">
          <input type="checkbox" className="h-4 w-4 mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500" {...register("agree", { required: true })} />
          <span className="text-gray-600 dark:text-gray-400">
            I agree to the <Link href="#" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium underline">Terms & Conditions</Link> and <Link href="#" className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium underline">Privacy Policy</Link>
          </span>
        </div>

        <div className="sm:col-span-2">
          <button type="submit" className="w-full rounded-lg bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 text-sm font-semibold hover:from-green-600 hover:to-emerald-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105">
            🚀 Create My Account
          </button>
        </div>
      </form>
    </div>
  );
}
