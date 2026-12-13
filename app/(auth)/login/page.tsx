import { signIn } from "@/lib/auth";

export default function LoginPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 px-4">
      <div className="w-full max-w-md p-6 sm:p-12 bg-white border border-gray-200 rounded-xl shadow-sm">
        <h1 className="text-2xl font-semibold mb-2">Welcome to ResumeIQ</h1>
        <p className="text-gray-500 mb-8">
          Sign in to build and manage your professional profile
        </p>

        <form
          action={async () => {
            "use server";
            await signIn("github", { redirectTo: "/profile" });
          }}
        >
          <button
            type="submit"
            className="w-full py-3 mb-3 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-700 transition-colors"
          >
            Sign in with GitHub
          </button>
        </form>

        <form
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: "/profile" });
          }}
        >
          <button
            type="submit"
            className="w-full py-3 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
          >
            Sign in with Google
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-gray-400 uppercase tracking-wide">
              or
            </span>
          </div>
        </div>

        <form
          action={async () => {
            "use server";
            await signIn("guest", { redirectTo: "/profile" });
          }}
        >
          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-medium hover:bg-indigo-100 transition-colors"
          >
            Continue as Guest
          </button>
        </form>
        <p className="text-xs text-gray-400 text-center mt-3">
          Guest mode uses a sample profile — perfect for recruiters or quick
          testing. No sign-up required.
        </p>
      </div>
    </div>
  );
}
