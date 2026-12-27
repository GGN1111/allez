/** Reads form fields as the API expects them: trimmed, with empty optional fields as null. */
export const formText = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

export const formOptional = (form: FormData, name: string) => formText(form, name) || null;

export function formNumber(form: FormData, name: string): number | null {
  const text = formText(form, name);
  return text === '' ? null : Number(text);
}
