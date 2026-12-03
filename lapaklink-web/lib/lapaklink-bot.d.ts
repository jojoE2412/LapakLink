declare module "lapaklink-bot/src/vercel-runtime.js" {
  export function processTelegramUpdate(update: unknown): Promise<void>;
  export function setTelegramCommands(): Promise<void>;
}
