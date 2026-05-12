import { Controller, Get, Post, Delete, Body, Param, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { ChatbotService } from "./chatbot.service";
import { SendMessageDto, ChatThread } from "./chatbot.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { GetUser } from "../../common/decorators/index";

@ApiTags("Chatbot")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("chatbot")
export class ChatbotController {
  constructor(private service: ChatbotService) {}

  @Post("threads")
  @ApiOperation({ summary: "Create a new chat thread" })
  createThread(@GetUser("id") userId: string): Promise<any> {
    return this.service.createThread(userId);
  }

  @Get("threads")
  @ApiOperation({ summary: "Get all chat threads for user" })
  getThreads(@GetUser("id") userId: string): Promise<any> {
    return this.service.getThreads(userId);
  }

  @Get("threads/:threadId")
  @ApiOperation({ summary: "Get a specific chat thread" })
  getThread(@Param("threadId") threadId: string): Promise<any> {
    return this.service.getThread(threadId);
  }

  @Post("threads/:threadId/messages")
  @ApiOperation({ summary: "Send a message in a thread" })
  sendMessage(
    @Param("threadId") threadId: string,
    @Body() dto: SendMessageDto,
    @GetUser("id") userId: string,
  ): Promise<any> {
    return this.service.sendMessage(threadId, dto.message, userId);
  }

  @Delete("threads/:threadId")
  @ApiOperation({ summary: "Delete a chat thread" })
  deleteThread(@Param("threadId") threadId: string, @GetUser("id") userId: string): Promise<any> {
    return this.service.deleteThread(threadId, userId);
  }
}