export async function readMessage(res: Response, fallback: string): Promise<string> {
    const body = await res.json().catch(() => ({}));

    return typeof body.message === 'string' ? body.message : fallback;
}