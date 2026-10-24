/** Erreur métier dont le message peut être montré tel quel à l'utilisateur. */
export class AppError extends Error {
  constructor(
    message: string,
    readonly code: "invalid" | "not_found" | "forbidden" | "limit" | "conflict" | "rate_limited" | "unavailable" = "invalid",
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const notFound = (what = "Élément") => new AppError(`${what} introuvable.`, "not_found");
export const forbidden = (msg = "Vous n'avez pas les droits nécessaires pour cette action.") => new AppError(msg, "forbidden");
