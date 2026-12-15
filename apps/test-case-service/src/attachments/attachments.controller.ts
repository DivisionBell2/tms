import { Controller } from "@nestjs/common";
import { MessagePattern, Payload } from "@nestjs/microservices";
import {
    type AttachTestCaseFileRequestDto,
    type ListTestCaseAttachmentLinksRequestDto,
    type DetachTestCaseFileRequestDto,
    CMD_TEST_CASE_ATTACHMENT_ATTACH,
    CMD_TEST_CASE_ATTACHMENT_DETACH,
    CMD_TEST_CASE_ATTACHMENT_LIST
} from "@tms/contracts";
import { AttachmentsService } from "./attachments.service";

@Controller()
export class AttachmentsController {
    constructor(private readonly attachments: AttachmentsService) {}

    @MessagePattern(CMD_TEST_CASE_ATTACHMENT_LIST)
    list(@Payload() dto: ListTestCaseAttachmentLinksRequestDto) {
        return this.attachments.list(dto);
    }

    @MessagePattern(CMD_TEST_CASE_ATTACHMENT_ATTACH)
    attach(@Payload() dto: AttachTestCaseFileRequestDto) {
        return this.attachments.attach(dto);
    }

    @MessagePattern(CMD_TEST_CASE_ATTACHMENT_DETACH)
    detach(@Payload() dto: DetachTestCaseFileRequestDto) {
        return this.attachments.detach(dto);
    }
}