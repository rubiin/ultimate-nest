import { BaseRepository } from "@common/database/index.js";
import { User } from "@entities";
import { ResetPasswordMail, VerifyEmailMail } from "@lib/mail/index.js";
import { InjectRepository } from "@mikro-orm/nestjs";
import {
  AuthenticationRegistry,
  EmailVerificationHandler,
  OidcAccountResolver,
  PasswordResetHandler,
  type EmailVerificationLink,
  type OAuthTokens,
  type OidcProfile,
  type OidcResolveContext,
  type PasswordResetAccount,
  type PasswordResetLink,
} from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { Mailer } from "@nestjs/mail";
import { capitalize, randomString } from "helper-fns";

@Injectable()
export class PasswordResetEmailHandler extends PasswordResetHandler {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: BaseRepository<User>,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler("passwordReset", this);
  }

  async findUser(email: string): Promise<PasswordResetAccount | null> {
    const user = await this.userRepository.findOne({ email }, { populate: ["password"] });

    if (!user) return null;

    return { email: user.email, id: String(user.id), passwordHash: user.password ?? null };
  }

  async send(link: PasswordResetLink): Promise<void> {
    const user = await this.userRepository.findOne({ id: Number(link.userId) });

    await this.mailer.send(ResetPasswordMail, {
      data: {
        firstName: capitalize(user?.firstName ?? "there"),
        url: link.url,
      },
      to: link.email,
    });
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.userRepository.nativeUpdate({ id: Number(userId) }, { password: passwordHash });
  }
}

@Injectable()
export class EmailVerificationEmailHandler extends EmailVerificationHandler {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: BaseRepository<User>,
    private readonly mailer: Mailer,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler("emailVerification", this);
  }

  async send(link: EmailVerificationLink): Promise<void> {
    const user = await this.userRepository.findOne({ id: Number(link.userId) });

    await this.mailer.send(VerifyEmailMail, {
      data: {
        firstName: capitalize(user?.firstName ?? "there"),
        url: link.url,
      },
      to: link.email,
    });
  }

  async markVerified(userId: string, email: string): Promise<boolean> {
    const affected = await this.userRepository.nativeUpdate(
      { email, id: Number(userId) },
      { isVerified: true },
    );

    return affected === 1;
  }

  isVerified(user: unknown): boolean {
    return user instanceof User && user.isVerified === true;
  }
}

@Injectable()
export class OidcUserResolver extends OidcAccountResolver {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: BaseRepository<User>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler("oidc", this);
  }

  async resolveUser(
    profile: OidcProfile,
    _tokens: OAuthTokens,
    _context: OidcResolveContext,
  ): Promise<{ id: string } | null> {
    if (!profile.email) return null;

    const existing = await this.userRepository.findOne({ email: profile.email });

    if (existing) return { id: String(existing.id) };

    if (!profile.emailVerified) return null;

    const [firstName, ...rest] = (profile.name ?? "User").split(" ");
    const user = this.userRepository.create({
      avatar:
        profile.picture ??
        `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name ?? "User")}`,
      bio: "",
      email: profile.email,
      firstName: firstName || "User",
      isVerified: true,
      lastName: rest.join(" ") || profile.provider,
      password: randomString({ length: 32, numbers: true, symbols: true }),
      username: profile.email,
    });

    await this.userRepository.getEntityManager().flush();

    return { id: String(user.id) };
  }
}
