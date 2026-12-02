import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

// Verificação otimista: só confere se o cookie de sessão existe. Quem já está
// logado e abre /login é mandado ao início pela própria página, que confere a
// sessão de verdade (um cookie de sessão apagada não pode causar redirecionamento).
// A verificação que vale é exigirPapel(), no servidor, em cada ação e consulta.
const PUBLICAS = ["/login", "/cadastro"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const temSessao = Boolean(getSessionCookie(request));
  const publica = PUBLICAS.some((p) => pathname.startsWith(p));

  if (!temSessao && !publica) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Tudo, menos a API do Better Auth, arquivos do Next e arquivos estáticos.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico)$).*)"],
};
