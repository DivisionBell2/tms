import type { TestCaseStepDto, UpsertTestCaseStepItemDto } from "@tms/contracts"
import {json, type RequestHandler } from "@sveltejs/kit";
import { forwardJson, jsonBody } from "$lib/server/proxy";

export const PUT: RequestHandler = async ({ params, request, cookies }) =>
    forwardJson( `/test-cases/${params.id}/steps`, jsonBody('PUT', await request.json()), cookies);