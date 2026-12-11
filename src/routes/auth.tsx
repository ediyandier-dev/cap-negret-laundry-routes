import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginDestination } from '@/lib/driver-access';
import { emailDeCodigo } from '@/lib/codigo';
import logoUrl from '@/assets/cap-negret-logo.png';

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar · Cap Negret Reparto" },
      { name: "description", content: "Accede a tu ruta de reparto." },
      { property: "og:title", content: "Entrar · Cap Negret Reparto" },
      { property: "og:description", content: "Accede a tu ruta de reparto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { como?: "admin" | "chofer" } => (s["como"] === "admin" || s["como"] === "chofer" ? { como: s["como"] } : {}),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<"entrar" | "registro">("entrar");
  const [apartado, setApartado] = useState<"chofer" | "admin">(Route.useSearch().como ?? "chofer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [conCodigo, setConCodigo] = useState(true);
  const [codigo, setCodigo] = useState("");
  const usaCodigo = modo === "entrar" && conCodigo;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword(usaCodigo ? { email: emailDeCodigo(codigo), password: codigo.trim().toUpperCase() } : { email, password });
        if (error) throw error;
        navigate({ to: loginDestination(apartado), replace: true });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL },
        });
        if (error) throw error;
        toast.success("Cuenta creada. Revisa tu email para confirmarla.");
        setModo("entrar");
      }
    } catch (err) {
      toast.error((err as Error).message === "Invalid login credentials" ? (usaCodigo ? "Código incorrecto" : "Email o contraseña incorrectos") : (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="cap-auth flex min-h-screen flex-col bg-background px-6 py-6 text-foreground">
      <div className="mx-auto mt-4 flex w-full max-w-sm flex-col items-center text-center">
        <img src={logoUrl} width={112} height={112} alt="Cap Negret Lavanderías" className="rounded-lg" />
        <h1 className="mt-5 text-3xl font-black">Cap Negret Reparto</h1>
        <p className="mt-2 text-muted-foreground">{apartado === "chofer" ? "Acceso de chófer" : "Acceso de administración"}</p>
        <div className="mt-6 grid w-full grid-cols-2 gap-1 rounded-lg bg-muted p-1"><Button type="button" variant={apartado === "chofer" ? "default" : "ghost"} className="h-12" onClick={() => setApartado("chofer")}>Chófer</Button><Button type="button" variant={apartado === "admin" ? "default" : "ghost"} className="h-12" onClick={() => setApartado("admin")}>Administrador</Button></div>
      </div>
      <form onSubmit={submit} className="mx-auto mt-6 w-full max-w-sm space-y-4 text-card-foreground">
        {usaCodigo ? <div className="space-y-2"><Label htmlFor="codigo" className="text-base">Código personal</Label><Input id="codigo" required autoComplete="one-time-code" autoCapitalize="characters" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} className="h-14 text-center font-mono text-2xl tracking-widest" /></div> : <>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-base">Email</Label>
          <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-14 text-lg" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pw" className="text-base">Contraseña</Label>
          <Input id="pw" type="password" required minLength={6} autoComplete={modo === "entrar" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="h-14 text-lg" />
        </div></>}
        <Button type="submit" size="xl" className="w-full" disabled={loading}>
          {loading ? "Un momento…" : modo === "entrar" ? "Entrar" : "Crear cuenta"}
        </Button>
        {modo === "entrar" && <Button variant="link" type="button" className="w-full py-2 font-bold" onClick={() => setConCodigo(!conCodigo)}>{conCodigo ? "Entrar con email y contraseña" : "Entrar con código"}</Button>}
        <p className="text-center text-sm text-muted-foreground">Las cuentas las crea el administrador en Cuentas.</p>
      </form>
    </div>
  );
}
