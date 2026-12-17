import { Injectable } from "@nestjs/common";
import type { Mailable } from "@nestjs/mail";

export interface ResetPasswordMailData {
  firstName: string;
  url: string;
}

@Injectable()
export class ResetPasswordMail implements Mailable<ResetPasswordMailData> {
  render({ firstName, url }: ResetPasswordMailData) {
    return {
      subject: "Reset your password",
      template: "reset",
      context: { firstName, url },
    };
  }
}
