import { useState, type FormEvent } from "react";
import { ArrowRight, Camera, Eye, EyeOff, Leaf, LoaderCircle, LockKeyhole, Mail, Sprout, UserRound } from "lucide-react";
import { loginUser, registerUser, requestPasswordReset, resetPassword, type AuthSession } from "../lib/api";
import type { Language } from "../lib/i18n";

type Mode = "login" | "register" | "forgot" | "reset";
export function AuthView({ language, onLanguage, onTrySoil, onAuthenticated }: { language: Language; onLanguage: () => void; onTrySoil: () => void; onAuthenticated: (session: AuthSession) => void }) {
  const appName = import.meta.env.VITE_APP_NAME?.trim() || "FARmgrowth";
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [phone, setPhone] = useState("");
  const [password, setPassword] = useState(""); const [resetToken, setResetToken] = useState(""); const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const hi = language === "hi";
  const copy = hi ? {
    eyebrow: "आपके खेत के लिए", title: mode === "register" ? "अपना किसान खाता बनाएँ" : mode === "forgot" ? "पासवर्ड रीसेट करें" : mode === "reset" ? "नया पासवर्ड चुनें" : "वापसी पर स्वागत है",
    intro: "मिट्टी, मौसम और फसल की जानकारी एक ही जगह पर रखें।", email: "ईमेल", password: "पासवर्ड", name: "पूरा नाम", phone: "मोबाइल नंबर (वैकल्पिक)", login: "साइन इन करें", register: "खाता बनाएँ", forgot: "पासवर्ड भूल गए?", reset: "रीसेट टोकन", submitReset: "पासवर्ड अपडेट करें", send: "रीसेट निर्देश माँगें", toRegister: "नया किसान खाता बनाएँ", toLogin: "साइन इन पर लौटें", min: "कम से कम 8 अक्षर", secure: "आपका डेटा सुरक्षित रखा जाता है", offline: "साइन इन के लिए FARmgrowth API कनेक्शन आवश्यक है।", working: "कृपया प्रतीक्षा करें…", footer: "खेती के बेहतर फैसलों के लिए बनाया गया।", trySoil: "खाते के बिना मिट्टी जाँचें", trySoilNote: "फ़ोटो का रंग जाँचें और बनावट के छोटे सवालों के जवाब दें।"
  } : {
    eyebrow: "MADE FOR YOUR FIELD", title: mode === "register" ? "Create your farmer account" : mode === "forgot" ? "Reset your password" : mode === "reset" ? "Choose a new password" : "Welcome back",
    intro: "Keep your soil, weather, and crop guidance together in one place.", email: "Email address", password: "Password", name: "Full name", phone: "Mobile number (optional)", login: "Sign in", register: "Create account", forgot: "Forgot password?", reset: "Reset token", submitReset: "Update password", send: "Request reset instructions", toRegister: "Create a farmer account", toLogin: "Back to sign in", min: "At least 8 characters", secure: "Your account details stay protected", offline: "The FARmgrowth API must be connected to sign in.", working: "Please wait…", footer: "Built for better decisions in the field.", trySoil: "Check soil without an account", trySoilNote: "Check the photo colour, then answer a few simple texture questions."
  };
  const changeMode = (next: Mode) => { setMode(next); setError(""); setNotice(""); };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "login") onAuthenticated(await loginUser(email.trim(), password));
      else if (mode === "register") onAuthenticated(await registerUser({ full_name: name.trim(), email: email.trim(), password, mobile_number: phone.trim() || undefined, preferred_language: language }));
      else if (mode === "forgot") {
        const result = await requestPasswordReset(email.trim());
        if (result.dev_reset_token) { setResetToken(result.dev_reset_token); setNotice(`${result.message} Development reset token is shown below.`); setMode("reset"); }
        else setNotice(result.message);
      } else { const result = await resetPassword(resetToken.trim(), password); setNotice(result.message); setPassword(""); setMode("login"); }
    } catch (reason) { setError(reason instanceof Error ? reason.message : copy.offline); }
    finally { setBusy(false); }
  };
  return <main className="min-h-screen bg-[#f6f5ef] lg:grid lg:grid-cols-[1.02fr_.98fr]">
    <section className="relative hidden overflow-hidden bg-[#173c2c] px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
      <div className="absolute -right-28 -top-28 h-[32rem] w-[32rem] rounded-full border border-white/10"/><div className="absolute -right-12 -top-12 h-[22rem] w-[22rem] rounded-full border border-white/10"/>
      <a href="#home" className="relative flex items-center gap-3 text-lg font-bold"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#d6e7b8] text-[#173c2c]"><Sprout size={23}/></span> {appName}</a>
      <div className="relative max-w-xl pb-16"><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/80"><Leaf size={14}/> {copy.eyebrow}</div><h1 className="font-display text-5xl leading-[1.12] xl:text-6xl">{hi ? "अपने खेत को समझें।" : "Know your field.\nGrow with confidence."}</h1><p className="mt-6 max-w-md text-base leading-7 text-white/70">{copy.intro}</p><div className="mt-10 flex items-center gap-3 text-sm text-white/60"><span className="h-2 w-2 rounded-full bg-[#b6d88b]"/> Starting with Madhya Pradesh, India</div></div>
      <div className="relative text-xs text-white/45">{copy.footer}</div>
    </section>
    <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-14 xl:px-24">
      <header className="flex items-center justify-between lg:justify-end"><a href="#home" className="flex items-center gap-2 font-bold text-forest-900 lg:hidden"><Sprout size={21}/> {appName}</a><button type="button" onClick={onLanguage} className="rounded-full border border-[#d8dfd5] bg-white px-3 py-2 text-xs font-semibold text-forest-800">{hi ? "English" : "हिंदी"}</button></header>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10"><div className="mb-8"><p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-agri-700">{copy.eyebrow}</p><h2 className="font-display text-4xl text-forest-950">{copy.title}</h2><p className="mt-3 text-sm leading-6 text-[#66736a]">{copy.intro}</p></div>
        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && <label className="block text-sm font-semibold text-forest-900">{copy.name}<span className="relative mt-2 block"><UserRound className="absolute left-3.5 top-3.5 text-[#8a978e]" size={18}/><input required minLength={2} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} className="w-full rounded-xl border border-[#d9dfd8] bg-white py-3 pl-11 pr-4 outline-none transition focus:border-agri-600 focus:ring-4 focus:ring-agri-100" /></span></label>}
          {(mode === "login" || mode === "register" || mode === "forgot") && <label className="block text-sm font-semibold text-forest-900">{copy.email}<span className="relative mt-2 block"><Mail className="absolute left-3.5 top-3.5 text-[#8a978e]" size={18}/><input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="w-full rounded-xl border border-[#d9dfd8] bg-white py-3 pl-11 pr-4 outline-none transition focus:border-agri-600 focus:ring-4 focus:ring-agri-100" placeholder="you@example.com" /></span></label>}
          {mode === "register" && <label className="block text-sm font-semibold text-forest-900">{copy.phone}<input type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} className="mt-2 w-full rounded-xl border border-[#d9dfd8] bg-white px-4 py-3 outline-none transition focus:border-agri-600 focus:ring-4 focus:ring-agri-100" placeholder="+91" /></label>}
          {(mode === "login" || mode === "register" || mode === "reset") && <label className="block text-sm font-semibold text-forest-900">{copy.password}<span className="relative mt-2 block"><LockKeyhole className="absolute left-3.5 top-3.5 text-[#8a978e]" size={18}/><input required type={showPassword ? "text" : "password"} minLength={mode === "login" ? 1 : 8} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-xl border border-[#d9dfd8] bg-white py-3 pl-11 pr-12 outline-none transition focus:border-agri-600 focus:ring-4 focus:ring-agri-100" placeholder={mode === "login" ? "••••••••" : copy.min}/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={()=>setShowPassword(!showPassword)} className="absolute right-3 top-3 rounded-md p-1 text-[#78867d]">{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></span></label>}
          {mode === "reset" && <label className="block text-sm font-semibold text-forest-900">{copy.reset}<input required minLength={16} value={resetToken} onChange={e=>setResetToken(e.target.value)} className="mt-2 w-full rounded-xl border border-[#d9dfd8] bg-white px-4 py-3 outline-none focus:border-agri-600 focus:ring-4 focus:ring-agri-100" /></label>}
          {mode === "login" && <div className="flex justify-end"><button type="button" onClick={()=>changeMode("forgot")} className="text-sm font-semibold text-agri-700 hover:text-forest-900">{copy.forgot}</button></div>}
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
          {notice && <p role="status" className="break-words rounded-xl border border-agri-100 bg-agri-100 px-4 py-3 text-sm text-forest-900">{notice}</p>}
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d593d] px-5 py-3.5 font-bold text-white shadow-lg shadow-[#1d593d]/15 transition hover:bg-[#16452f] disabled:cursor-wait disabled:opacity-70">{busy && <LoaderCircle size={18} className="animate-spin"/>}{busy ? copy.working : mode === "login" ? copy.login : mode === "register" ? copy.register : mode === "forgot" ? copy.send : copy.submitReset}{!busy && <ArrowRight size={17}/>}</button>
        </form>
        {mode === "login" && <div className="mt-4 rounded-xl border border-[#d9dfd8] bg-white/70 p-4"><button type="button" onClick={onTrySoil} className="flex w-full items-center justify-center gap-2 rounded-xl border border-agri-600/30 bg-agri-100/60 px-4 py-3 text-sm font-bold text-forest-900 transition hover:bg-agri-100"><Camera size={17}/>{copy.trySoil}</button><p className="mt-2 text-center text-xs text-[#657268]">{copy.trySoilNote}</p></div>}
        <div className="mt-6 text-center text-sm text-[#657268]">{mode === "login" ? <button type="button" onClick={()=>changeMode("register")} className="font-bold text-agri-700">{copy.toRegister}</button> : <button type="button" onClick={()=>changeMode("login")} className="font-bold text-agri-700">{copy.toLogin}</button>}</div>
        <div className="mt-9 flex items-center justify-center gap-2 border-t border-[#e1e5df] pt-5 text-xs text-[#819087]"><LockKeyhole size={14}/>{copy.secure}</div>
      </div><footer className="pb-3 text-center text-xs text-[#849087] lg:hidden">{copy.footer}</footer>
    </section>
  </main>;
}

