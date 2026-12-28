import { json, type Cookies } from "@sveltejs/kit";

export function jsonBody(method: string, body: unknown): RequestInit {
    return {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    }
}

export async function forwardJson(
    _path: string,
    _init: RequestInit,
    _cookies: Cookies
): Promise<Response> {
    return json({ message: 'forwardJson еще не написан' }, { status: 501 });
}