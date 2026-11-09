import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar · Reparto Lavandería" },
      { name: "description", content: "Accede a tu ruta de reparto." },
      { property: "og:title", content: "Entrar · Reparto Lavandería" },
      { property: "og:description", content: "Accede a tu ruta de reparto." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<"entrar" | "registro">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/ruta", replace: true });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("Cuenta creada. Revisa tu email para confirmarla.");
        setModo("entrar");
      }
    } catch (err) {
      toast.error((err as Error).message === "Invalid login credentials" ? "Email o contraseña incorrectos" : (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-header px-6 py-10 text-header-foreground">
      <div className="mx-auto mt-8 flex w-full max-w-sm flex-col items-center text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-accent text-accent-foreground">
          <Truck className="h-10 w-10" />
        </div>
        <h1 className="mt-5 text-3xl font-black">Reparto Lavandería</h1>
        <p className="mt-1 opacity-80">{modo === "entrar" ? "Entra para ver tu ruta" : "Crea tu cuenta de chófer"}</p>
      </div>
      <form onSubmit={submit} className="mx-auto mt-8 w-full max-w-sm space-y-4 rounded-2xl bg-card p-5 text-card-foreground">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-base">Email</Label>
          <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-14 text-lg" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pw" className="text-base">Contraseña</Label>
          <Input id="pw" type="password" required minLength={6} autoComplete={modo === "entrar" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="h-14 text-lg" />
        </div>
        <Button type="submit" size="xl" className="w-full" disabled={loading}>
          {loading ? "Un momento…" : modo === "entrar" ? "Entrar" : "Crear cuenta"}
        </Button>
        <button type="button" className="w-full py-2 font-bold text-primary underline" onClick={() => setModo(modo === "entrar" ? "registro" : "entrar")}>
          {modo === "entrar" ? "¿No tienes cuenta? Regístrate" : "Ya tengo cuenta"}
        </button>
      </form>
    </div>
  );
}
