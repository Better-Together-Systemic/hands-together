export const el = (id) => document.getElementById(id);

/* A pessoa pediu menos movimento no aparelho? */
export const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
