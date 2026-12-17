import { Module } from "@nestjs/common";

import { UserController } from "./user.controller.js";
import { UserService } from "./user.service.js";

@Module({
  controllers: [UserController],
  exports: [UserService],
  imports: [],
  providers: [UserService],
})
export class UserModule {}
