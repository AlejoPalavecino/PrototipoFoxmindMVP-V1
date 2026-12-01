import { CodedError } from '../../../../../../src/core/domain/shared/coded-error.ts';
export class MailError extends CodedError<"MAIL_CONFIGURATION_INVALID" | "MAIL_INPUT_INVALID" | "MAIL_DELIVERY_UNAVAILABLE"> {
  constructor(code: MailError['code']) {
    super(code);
    this.name = "MailError";
  }
}
