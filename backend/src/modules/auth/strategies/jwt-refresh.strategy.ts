import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { ConfigService } from "@nestjs/config";
import { Request } from "express";
import { PrismaService } from "../../../prisma/prisma.service";
import * as argon2 from "argon2";
@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, "jwt-refresh") {
  constructor(config: ConfigService, private prisma: PrismaService) {
    super({ jwtFromRequest: ExtractJwt.fromBodyField("refreshToken"), ignoreExpiration: false, secretOrKey: config.get<string>("JWT_REFRESH_SECRET"), passReqToCallback: true });
  }
  async validate(req: Request, payload: { sub: string; email: string }) {
    const { refreshToken } = req.body;
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user?.refreshToken) throw new UnauthorizedException();
    const matches = await argon2.verify(user.refreshToken, refreshToken);
    if (!matches) throw new UnauthorizedException("Invalid refresh token");
    return user;
  }
}
