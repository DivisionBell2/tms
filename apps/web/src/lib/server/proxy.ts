import { json, type Cookies } from "@sveltejs/kit";
import { gatewayFetch } from "./gateway";

export function jsonBody(method: string, body: unknown): RequestInit {
    return {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    }
}

export async function forwardJson(path: string, init: RequestInit, cookies: Cookies): Promise<Response> {
    try {
        const res = await gatewayFetch(path, init, cookies);
        const body: unknown = await res.json().catch(() => ({}));

        return json(body, { status: res.status });
    } catch {
        return json({ message: 'Сервис временно недоступен' }, { status: 503 });
    }
}