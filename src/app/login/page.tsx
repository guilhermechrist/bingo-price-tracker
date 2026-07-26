import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200/70 bg-white p-8 shadow-lg shadow-indigo-100">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-2xl shadow-sm shadow-indigo-200">
          🎯
        </div>
        <h1 className="mb-1 text-xl font-semibold text-neutral-900">Monitor de Preços</h1>
        <p className="mb-6 text-sm text-neutral-500">Entre para ver e gerenciar os produtos do bingo.</p>
        <LoginForm />
      </div>
    </div>
  );
}
