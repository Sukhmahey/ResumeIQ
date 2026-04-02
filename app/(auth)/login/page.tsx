import { signIn } from "@/lib/auth";

export default function LoginPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <div className="w-full max-w-md p-12 bg-white border border-gray-200 rounded-xl shadow-sm">
        <h1 className="text-2xl font-semibold mb-2">Welcome to ResumeIQ</h1>
        <p className="text-gray-500 mb-8">
          Sign in to build your AI-powered resume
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
      </div>
    </div>
  );
}
