import { Body, Controller, Get, Inject, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ChecklistDto, CMD_CHECKLIST_CREATE, CMD_USER_GET_BY_ID, CreateChecklistRequestDto, ListChecklistsResponseDto, UserPublicDto } from "@tms/contracts";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ClientProxy } from "@nestjs/microservices";
import { type AuthedRequest } from "../auth/auth-http.controller";
import { firstValueFrom } from "rxjs";

type CreateChecklistBody = Omit<CreateChecklistRequestDto, 'authorId' | 'authorName'>;

@UseGuards(JwtAuthGuard)
@Controller('checklists')
export class ChecklistsHttpController {
    constructor(@Inject('NATS_CLIENT') private readonly nats: ClientProxy) {}

    @Post()
    async create(@Req() req: AuthedRequest, @Body() body: CreateChecklistBody): Promise<ChecklistDto> {
        const author = await firstValueFrom(
            this.nats.send<UserPublicDto>(CMD_USER_GET_BY_ID, { userId: req.userId})
        );

        const dto: CreateChecklistRequestDto = {
            ...body,
            authorId: req.userId,
            authorName: author.displayName
        }

        return firstValueFrom(this.nats.send<ChecklistDto>(CMD_CHECKLIST_CREATE, dto));
    }

    @Get()
    async list(
        @Query('page') _page = '1',
        @Query('pageSize') _pageSize = '20',
        @Query('filter') _filter?: string
    ): Promise<ListChecklistsResponseDto> {
        return { items: [], total: 9, page: 1, pageSize: 20 };
    }
}