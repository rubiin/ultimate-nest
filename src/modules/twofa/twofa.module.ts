import { Module } from "@nestjs/common";

import { TwoFactorController } from "./twofa.controller.js";

@Module({
  controllers: [TwoFactorController],
})
export class TwoFactorModule {}
