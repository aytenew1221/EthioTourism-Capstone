import { Body, Controller, Post, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthGuard } from '../auth/auth.guard';
@Controller('favorites')
@UseGuards(AuthGuard)
export class FavoritesController {
  constructor(private prisma:PrismaService){}
  @Post() async toggle(@Req() req:any,@Body() b:any){
    const destinationId=String(b.destinationId||''); if(!destinationId) throw new BadRequestException('Destination id is required.');
    const user=await this.prisma.user.findUnique({where:{id:req.user.id},select:{favorites:true}}); if(!user) throw new BadRequestException('User not found.');
    const current=Array.isArray(user.favorites)?user.favorites:[];
    const favorites=current.includes(destinationId)?current.filter(id=>id!==destinationId):[...current,destinationId];
    await this.prisma.user.update({where:{id:req.user.id},data:{favorites}});
    return {favorites};
  }
}
