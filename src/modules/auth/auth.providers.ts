import { BaseRepository } from "@common/database/index.js";
import { User } from "@entities";
import { InjectRepository } from "@mikro-orm/nestjs";
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  SessionCookieProvider,
  type JwtClaims,
  type SessionRecord,
} from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<User> {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: BaseRepository<User>,
    registry: AuthenticationRegistry,
  ) {
    super({ realm: "nestify" });
    registry.registerProvider(this);
  }

  protected async validate({ sub }: JwtClaims): Promise<User | null> {
    return sub ? this.loadUser(sub) : null;
  }

  private async loadUser(userId: string): Promise<User | null> {
    const id = Number(userId);

    if (!Number.isSafeInteger(id)) return null;

    return (await this.userRepository.findOne({ id, isActive: true })) ?? null;
  }
}

@Injectable()
export class SessionAuthProvider extends SessionCookieProvider<User> {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: BaseRepository<User>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected async validate(session: SessionRecord): Promise<User | null> {
    const id = Number(session.userId);

    if (!Number.isSafeInteger(id)) return null;

    return (await this.userRepository.findOne({ id, isActive: true })) ?? null;
  }
}
