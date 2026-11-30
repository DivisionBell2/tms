import { Controller } from "@nestjs/common";
import { FilesService } from "./files.service";
import { EventPattern, MessagePattern, Payload } from "@nestjs/microservices";
import {
    CMD_FILE_DELETE,
    CMD_FILE_GET_META,
    CMD_FILE_UPLOAD,
    type FileGetMetaRequestDto,
    type FileUploadRequestDto,
    type FileDeleteRequestDto,
    type FileDeleteManyRequestDto,
    type TestCaseDeletedEventDto,
    CMD_FILE_DELETE_MANY,
    EVENT_TEST_CASE_DELETED
} from "@tms/contracts";

@Controller()
export class FilesController {
    constructor(private readonly files: FilesService) { }

    async CMD_FILE_DELETE_MANY(_dto: FileDeleteManyRequestDto): Promise<{ deleted: number }> {
        throw new Error("deleteMany еще не написан");
    }

    @MessagePattern(CMD_FILE_UPLOAD)
    upload(@Payload() dto: FileUploadRequestDto) {
        return this.files.upload(dto);
    }

    @MessagePattern(CMD_FILE_GET_META)
    getMeta(@Payload() dto: FileGetMetaRequestDto) {
        return this.files.getMeta(dto);
    }

    @MessagePattern(CMD_FILE_DELETE_MANY)
    deleteMany(@Payload() dto: FileDeleteManyRequestDto) {
        return this.files.deleteMany(dto);
    }

    @EventPattern(EVENT_TEST_CASE_DELETED)
    onTestCaseDeleted(@Payload() event: TestCaseDeletedEventDto) {
        return this.files.deleteMany({ fileIds: event.fileIds })
    }
}