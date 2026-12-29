import { forwardJson, jsonBody } from "$lib/server/proxy";
import type { RequestHandler } from "@sveltejs/kit";

export const GET: RequestHandler = ({ url, cookies }) => forwardJson(`/checklists${url.search}`, {}, cookies);

export const POST: RequestHandler = async ({ request, cookies }) =>
    forwardJson('/checklists', jsonBody('POST', await request.json()), cookies);

export const PUT: RequestHandler = async ({ params, request, cookies }) =>
    forwardJson( `/checklists/${params.id}`, jsonBody('PUT', await request.json()), cookies);