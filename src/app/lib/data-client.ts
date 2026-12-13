export async function dataRequest<T>(action: string, values: object = {}): Promise<T> {
  const response = await fetch("/api/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...values }),
  });
  if (!response.ok) {
    throw new Error(`Data request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export async function uploadProfileImage<T>(file: File): Promise<T> {
  const form = new FormData();
  form.set("action", "storage-upload");
  form.set("file", file);
  const response = await fetch("/api/data", { method: "POST", body: form });
  if (!response.ok) {
    throw new Error(`Image upload failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}
