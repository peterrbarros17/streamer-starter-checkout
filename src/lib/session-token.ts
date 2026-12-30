/**
 * Token de staging da Juntos Se Faz, guardado SOMENTE na sessão do
 * navegador (`sessionStorage`): some ao fechar a aba, nunca vai para o
 * código, para o repositório ou para variável `NEXT_PUBLIC_*`. O único
 * destino do token é o header `Authorization` da chamada à API de staging.
 */

const STORAGE_KEY = "juntos-se-faz-staging-token";

export function loadSessionToken(): string {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveSessionToken(token: string): void {
  try {
    if (token) {
      window.sessionStorage.setItem(STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // sessionStorage indisponível (ex.: modo privado restrito): o token
    // continua só na memória da tela, sem persistir.
  }
}

export function clearSessionToken(): void {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nada a limpar se o storage estiver indisponível.
  }
}
