import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MdEmail,
  MdLock,
  MdVisibility,
  MdVisibilityOff,
  MdDirectionsCar,
  MdPerson,
  MdRoute,
  MdLocalGasStation,
  MdBuild,
  MdDescription,
  MdError,
  MdArrowForward,
  MdTrendingUp,
  MdCheckCircle,
  MdLocationOn,
  MdShield,
} from "react-icons/md";
import { useAuth } from "../../context/AuthContext";


/* =========================================================
   HERO CONTENT
========================================================= */

const featureSlides = [
  {
    title: "Every vehicle. Every driver.",
    highlight: "One dashboard.",
    text: "Track maintenance, fuel spend, trips and driver assignments — all in a single, real-time control centre.",
  },
  {
    title: "Fuel, service & costs.",
    highlight: "Fully visible.",
    text: "Log bills, monitor service due dates and keep expense claims under control across your entire fleet.",
  },
  {
    title: "Assignments that work.",
    highlight: "Drivers matched.",
    text: "Assign vehicles to drivers, track status and keep your operations organised without spreadsheets.",
  },
];

const modulePills = [
  { icon: MdDirectionsCar, label: "Vehicles" },
  { icon: MdPerson, label: "Drivers" },
  { icon: MdRoute, label: "Trips" },
  { icon: MdLocalGasStation, label: "Fuel" },
  { icon: MdBuild, label: "Service" },
  { icon: MdDescription, label: "Documents" },
];


/* =========================================================
   ANIMATED BACKGROUND
   (always rendered full-page — behind the card on mobile,
   behind the hero text on desktop — so the theme and the
   car animation show up on every screen size)
========================================================= */

const AnimatedBackground = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#060d21] via-[#0d1e4d] to-[#123a7c]">
    {/* Soft blurred color blobs */}
    <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#1769ff]/25 blur-[100px] animate-[drift_14s_ease-in-out_infinite]" />
    <div className="absolute bottom-[-6rem] right-[-6rem] h-[26rem] w-[26rem] rounded-full bg-cyan-400/15 blur-[110px] animate-[drift_18s_ease-in-out_infinite_reverse]" />
    <div className="absolute left-1/2 top-1/3 h-56 w-56 -translate-x-1/2 rounded-full bg-white/5 blur-3xl animate-[drift_10s_ease-in-out_infinite]" />

    {/* Floating twinkling particles */}
    {[...Array(16)].map((_, i) => (
      <span
        key={i}
        className="absolute rounded-full bg-white/25"
        style={{
          width: `${3 + (i % 3)}px`,
          height: `${3 + (i % 3)}px`,
          left: `${(i * 31) % 96}%`,
          top: `${(i * 47) % 92}%`,
          animation: `twinkle ${4 + (i % 5)}s ease-in-out ${i * 0.4}s infinite`,
        }}
      />
    ))}

    {/* Animated route + car */}
    <div className="absolute inset-x-6 top-[38%] h-[200px] w-[calc(100%-3rem)] sm:top-[42%] sm:h-[220px] md:inset-x-10 md:w-[calc(100%-5rem)]">
      <svg className="h-full w-full opacity-90" viewBox="0 0 400 160" preserveAspectRatio="none" fill="none">
        <path
          d="M10,140 C 90,140 70,40 150,40 S 230,120 290,80 S 330,20 390,20"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="2.5"
          strokeDasharray="1 10"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx="10" cy="140" r="5" fill="#5eead4" />
        <circle cx="150" cy="40" r="4.5" fill="#93c5fd" className="animate-[popIn_0.5s_ease-out_0.6s_both]" />
        <circle cx="290" cy="80" r="4.5" fill="#93c5fd" className="animate-[popIn_0.5s_ease-out_1.1s_both]" />
        <circle cx="390" cy="20" r="5.5" fill="#5eead4" className="animate-[popIn_0.5s_ease-out_1.6s_both]" />
      </svg>

      <div className="absolute left-0 top-0 h-full w-full [animation:driveRoute_6s_ease-in-out_infinite]">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#123a7c] shadow-lg shadow-black/30">
          <MdDirectionsCar size={19} />
        </div>
      </div>
    </div>
  </div>
);


/* =========================================================
   LOGIN PAGE
========================================================= */

const Login = () => {
  const navigate = useNavigate();
  const { signIn, user, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [slide, setSlide] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem("vms_remember_email");
    if (saved) setEmail(saved);
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      navigate("/", { replace: true });
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % featureSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter email and password.");
      return;
    }

    try {
      setLoading(true);
      await signIn(email.trim(), password);

      if (remember) {
        localStorage.setItem("vms_remember_email", email.trim());
      } else {
        localStorage.removeItem("vms_remember_email");
      }

      navigate("/", { replace: true });
    } catch (err) {
      console.error("LOGIN ERROR:", err);
      setError(err?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  const current = featureSlides[slide];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#060d21]">
      {/* Themed background — always rendered, full page, on every screen size */}
      <AnimatedBackground />

      {/* Content layer */}
      <div className="relative z-10 flex min-h-screen flex-col lg:flex-row">
        {/* ========== HERO TEXT — desktop only ========== */}

        <div className="relative hidden w-[46%] flex-col justify-between p-10 text-white lg:flex xl:w-[48%]">
          {/* Brand */}
          <div
            className={`flex items-center gap-3 transition-all duration-700 ${
              mounted ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 shadow-lg shadow-black/20 ring-1 ring-white/20 backdrop-blur">
              <MdDirectionsCar size={26} className="text-white" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">Vehicle Management System</p>
              <p className="text-xs font-medium text-blue-100/80">One Platform. Complete Fleet Control.</p>
            </div>
          </div>

          {/* Hero copy */}
          <div className="max-w-lg">
            <div key={slide} className="animate-[fadeUp_0.5s_ease-out]">
              <h1 className="text-4xl font-bold leading-[1.15] tracking-tight xl:text-5xl">
                {current.title}
                <br />
                <span className="bg-gradient-to-r from-cyan-200 to-blue-100 bg-clip-text text-transparent">
                  {current.highlight}
                </span>
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-blue-50/80 xl:text-lg">
                {current.text}
              </p>
            </div>

            {/* Glass KPI preview card */}
            <div
              className={`mt-40 rounded-2xl border border-white/15 bg-white/[0.07] p-4 shadow-2xl shadow-black/20 backdrop-blur-md transition-all duration-700 sm:mt-32 ${
                mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
              }`}
              style={{ transitionDelay: "250ms" }}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-100/70">
                  This month
                </p>
                <span className="flex items-center gap-1 rounded-full bg-green-400/20 px-2 py-0.5 text-[11px] font-semibold text-green-200">
                  <MdTrendingUp size={12} />
                  On track
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-xl font-bold">128</p>
                  <p className="text-[11px] text-blue-100/70">Trips</p>
                </div>
                <div>
                  <p className="text-xl font-bold">₹42K</p>
                  <p className="text-[11px] text-blue-100/70">Fuel Cost</p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-xl font-bold">
                    <MdCheckCircle size={16} className="text-green-300" />
                    32
                  </p>
                  <p className="text-[11px] text-blue-100/70">Vehicles</p>
                </div>
              </div>
            </div>

            {/* Module pills */}
            <div className="mt-5 flex flex-wrap gap-2">
              {modulePills.map((item, index) => (
                <div
                  key={item.label}
                  className={`flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-semibold text-white/90 backdrop-blur transition-all duration-500 ${
                    mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                  }`}
                  style={{ transitionDelay: `${350 + index * 70}ms` }}
                >
                  <item.icon size={14} />
                  {item.label}
                </div>
              ))}
            </div>

            {/* Slide dots */}
            <div className="mt-7 flex items-center gap-2">
              {featureSlides.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setSlide(index)}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    index === slide ? "w-10 bg-white" : "w-4 bg-white/35 hover:bg-white/55"
                  }`}
                  aria-label={`Slide ${index + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Footer */}
          <p className="text-xs text-blue-100/60">
            © {new Date().getFullYear()} VMS Admin Portal
          </p>
        </div>

        {/* ========== LOGIN CARD — every screen size ========== */}

        <div className="flex w-full flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div
            className={`relative w-full max-w-[420px] transition-all duration-700 ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            {/* Mobile brand */}
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white shadow-lg ring-1 ring-white/20 backdrop-blur">
                <MdDirectionsCar size={22} />
              </div>
              <div>
                <p className="text-base font-bold text-white">Vehicle Management System</p>
                <p className="text-xs text-blue-100/70">One Platform. Complete Fleet Control.</p>
              </div>
            </div>

            {/* Card */}
            <div className="relative rounded-[28px] bg-white/95 p-7 shadow-[0_20px_60px_-10px_rgba(0,0,0,0.45)] ring-1 ring-white/10 backdrop-blur-xl sm:p-9">
              <div className="mb-7 flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1769ff] to-[#123a7c] text-white shadow-lg shadow-blue-200">
                  <MdShield size={22} />
                </div>
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-[#0d1830] sm:text-2xl">
                    Welcome back
                  </h2>
                  <p className="text-sm text-slate-500">Sign in to manage your fleet</p>
                </div>
              </div>

              {error && (
                <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 animate-[fadeUp_0.3s_ease-out]">
                  <MdError size={20} className="mt-0.5 shrink-0" />
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Email address
                  </label>
                  <div className="group relative">
                    <MdEmail
                      size={20}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-blue-500"
                    />
                    <input
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@shakthisolar.com"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-11 pr-4 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="group relative">
                    <MdLock
                      size={20}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-blue-500"
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-11 pr-12 text-sm font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <MdVisibilityOff size={20} /> : <MdVisibility size={20} />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2 select-none">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-slate-600">Remember me</span>
                  </label>
                  <button
                    type="button"
                    className="text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                    onClick={() =>
                      setError("Password reset will be available after admin setup is complete.")
                    }
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading || authLoading}
                  className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#1769ff] to-[#123a7c] text-sm font-bold text-white shadow-lg shadow-blue-200 transition-all hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                  {loading ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in
                      <MdArrowForward
                        size={18}
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-semibold tracking-wider text-slate-400">
                  ADMIN ACCESS
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <p className="mt-5 text-center text-sm text-slate-500">
                Need access?{" "}
                <span className="font-semibold text-blue-600">Contact your administrator</span>
              </p>
            </div>

            <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-blue-100/70">
              <MdLocationOn size={14} />
              Secured by Supabase Auth 
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes drift {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(20px, -24px) scale(1.08); }
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.15; transform: translateY(0); }
          50% { opacity: 0.85; transform: translateY(-6px); }
        }
        @keyframes popIn {
          from { opacity: 0; transform: scale(0); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes driveRoute {
          0% { left: 1%; top: 85%; opacity: 0; }
          8% { opacity: 1; }
          25% { left: 35%; top: 22%; }
          50% { left: 70%; top: 48%; }
          75% { left: 95%; top: 10%; }
          92% { opacity: 0; }
          100% { left: 1%; top: 85%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default Login;