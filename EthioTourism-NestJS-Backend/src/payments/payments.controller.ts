import { Body, Controller, Get, Patch, Post, Query, Req, UseGuards, ForbiddenException, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthGuard } from '../auth/auth.guard';
import { hasPermission } from '../common/roles';
import { getOrganizationIdsForPermission } from '../common/organization-relationship-access';
import { hasAdminPermission, isAdministrator, isOrganizationOwner } from '../common/permissions';
@Controller()
export class PaymentsController {
  constructor(private prisma: PrismaService) {}
  @Get('payment-recipients') async recipients(@Query('type') type?: string) { const rows = await this.prisma.paymentRecipient.findMany({ where: { isActive: true, isVerified: true, verificationStatus: 'verified', organization: { status: 'approved' }, ...(type ? { type } : {}) }, select: { id: true, type: true, name: true, bankName: true, accountName: true, accountNumber: true, telebirrNumber: true, organizationId: true } }); return { recipients: rows }; }
  @Post('payments') @UseGuards(AuthGuard) async create(@Req() req: any, @Body() b: any) {
    const bookingId=String(b.bookingId||''),method=String(b.method||'');
    if(!bookingId||!['demo','telebirr','bank_transfer'].includes(method))throw new BadRequestException('Select a booking and valid payment method.');
    const booking=await this.prisma.booking.findUnique({where:{id:bookingId}});if(!booking)throw new NotFoundException('Booking not found.');if(booking.userId!==req.user.id)throw new ForbiddenException('You cannot submit payment for this booking.');if(['cancelled','completed'].includes(booking.status)||booking.paymentStatus==='paid')throw new ConflictException('This booking cannot accept a payment request.');
    if(await this.prisma.payment.findFirst({where:{bookingId,status:'pending'}}))throw new ConflictException('A payment request is already pending for this booking.');
    const subtotal=Math.round(Number(booking.amountETB)*100)/100;if(!Number.isFinite(subtotal)||subtotal<=0)throw new BadRequestException('The booking amount is invalid.');const fee=Math.round(subtotal*0.05*100)/100,total=Math.round((subtotal+fee)*100)/100;
    let details:any={};let metadata:any={};
    if(method==='demo')metadata={demoOnly:true,note:'SIMULATED PAYMENT — NO MONEY TRANSFERRED'};
    if(method==='telebirr'){
      const phone=String(b.phone||'').trim().replace(/[\s()-]/g,'');let normalized=phone;
      if(/^0[79]\d{8}$/.test(phone))normalized=`+251${phone.slice(1)}`;else if(/^(?:\+?251)[79]\d{8}$/.test(phone))normalized=phone.startsWith('+')?phone:`+${phone}`;else if(/^[79]\d{8}$/.test(phone))normalized=`+251${phone}`;else throw new BadRequestException('Enter a valid Ethiopian Telebirr phone number.');
      const recipient=await this.prisma.paymentRecipient.findFirst({where:{id:String(b.recipientId||''),type:String(b.recipientType||''),isActive:true,isVerified:true,verificationStatus:'verified',organization:{status:'approved'}}});if(!recipient)throw new ConflictException('Select an approved and verified receiving account.');if(!recipient.telebirrNumber)throw new ConflictException('The selected organization has not configured a Telebirr receiving number.');
      details={recipientId:recipient.id,recipientType:recipient.type,recipientName:recipient.name,accountName:recipient.accountName,accountNumber:recipient.telebirrNumber,phone:normalized};metadata={receivingBankName:recipient.bankName||null,organizationId:recipient.organizationId||null};
    }
    if(method==='bank_transfer'){
      const banks:any={amhara:'Amhara Bank',awash:'Awash Bank',abyssinia:'Bank of Abyssinia',cbe:'Commercial Bank of Ethiopia (CBE)',wegagen:'Wegagen Bank',abay:'Abay Bank'};const bankId=String(b.bankId||''),reference=String(b.reference||'').trim();if(!banks[bankId])throw new BadRequestException('Select a supported bank.');if(reference.length<4||reference.length>100)throw new BadRequestException('Enter a valid bank transfer reference.');
      const recipient=await this.prisma.paymentRecipient.findFirst({where:{id:String(b.recipientId||''),type:String(b.recipientType||''),isActive:true,isVerified:true,verificationStatus:'verified',organization:{status:'approved'}}});if(!recipient)throw new ConflictException('Select an approved and verified receiving account.');if(!recipient.accountName||!recipient.accountNumber)throw new ConflictException('The selected organization has incomplete receiving-account details.');
      details={recipientId:recipient.id,recipientType:recipient.type,recipientName:recipient.name,accountName:recipient.accountName,accountNumber:recipient.accountNumber,bankId,bankName:banks[bankId],reference};metadata={receivingBankName:recipient.bankName||null,organizationId:recipient.organizationId||null,recipientRegistrationNo:recipient.registrationNo||null};
    }
    const payment=await this.prisma.payment.create({data:{bookingId,userId:req.user.id,method,...details,subtotalETB:subtotal,serviceFeeETB:fee,totalETB:total,currency:'ETB',status:'pending',metadata}});
    await this.prisma.notification.createMany({data:[{userId:req.user.id,type:'payment_pending',title:'Payment request pending',message:method==='demo'?`Demo payment ${payment.id} was submitted. No money was transferred.`:`Payment request ${payment.id} was received and is awaiting verification.`,relatedId:booking.id},{role:'staff_admin',type:'payment_pending',title:'Payment needs review',message:`${method==='demo'?'DEMO payment':method} request ${payment.id} for ${total} ETB needs review.`,relatedId:booking.id}]});
    return {message:method==='demo'?'Demo payment request saved. No money was transferred. Staff verification is required.':'Payment request saved as pending. Payment is not yet confirmed.',payment:this.safePayment(payment)};
  }

  @Get('payments')
  @UseGuards(AuthGuard)
  async list(@Req() req: any, @Query('mine') mine?: string) {
    let where: any;

    if (mine === '1') {
      where = { userId: req.user.id };
    } else if (isAdministrator(req.user)) {
      const canRead = hasAdminPermission(req.user, 'payments:read');

      if (!canRead) {
        where = { userId: req.user.id };
      } else if (req.user.role === 'super_admin' || req.user.role === 'admin') {
        where = {};
      } else {
        const ownedIds = req.user.ownedOrganizationIds || [];
        where = {
          booking: {
            organizationId: { in: ownedIds.length ? ownedIds : ['__none__'] },
          },
        };
      }
    } else if (hasPermission(req.user, 'payments:read')) {
      const organizationIds = await getOrganizationIdsForPermission(
        this.prisma,
        req.user,
        'payments:read',
      );
      where = {
        booking: {
          organizationId: {
            in: organizationIds.length ? organizationIds : ['__none__'],
          },
        },
      };
    } else {
      where = { userId: req.user.id };
    }

    const rows = await this.prisma.payment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 500,
    });

    return { payments: rows.map((p) => this.safePayment(p)) };
  }
  private safePayment(p: any) { const mask=(v?:string|null)=>v ? `****${v.replace(/\s/g,'').slice(-4)}` : null; return { id:p.id, bookingId:p.bookingId, userId:p.userId, method:p.method, recipientType:p.recipientType, recipientId:p.recipientId, recipientName:p.recipientName, bankId:p.bankId, bankName:p.bankName, accountName:p.accountName, accountNumberMasked:mask(p.accountNumber), phoneMasked:mask(p.phone), reference:p.reference, subtotalETB:Number(p.subtotalETB), serviceFeeETB:Number(p.serviceFeeETB), totalETB:Number(p.totalETB), currency:p.currency, status:p.status, verifiedAt:p.verifiedAt, verifiedBy:p.verifiedBy, demoOnly:(p.metadata as any)?.demoOnly===true, createdAt:p.createdAt, updatedAt:p.updatedAt }; }
  @Get('payments/refunds')
  @UseGuards(AuthGuard)
  async refunds(@Req() req: any) {
    let where: any;

    if (req.user.role === 'super_admin') {
      where = {};
    } else if (isAdministrator(req.user)) {
      if (!hasAdminPermission(req.user, 'payments:verify')) {
        where = { requesterId: req.user.id };
      } else if (req.user.role === 'admin') {
        where = {};
      } else {
        const ownedIds = req.user.ownedOrganizationIds || [];
        where = {
          payment: {
            booking: {
              organizationId: { in: ownedIds.length ? ownedIds : ['__none__'] },
            },
          },
        };
      }
    } else if (hasPermission(req.user, 'payments:verify')) {
      where = {
        payment: {
          booking: {
            organizationId: req.user.organizationId || '__none__',
          },
        },
      };
    } else {
      where = { requesterId: req.user.id };
    }

    return {
      refunds: await this.prisma.refundRequest.findMany({
        where,
        include: {
          payment: {
            select: {
              id: true,
              bookingId: true,
              totalETB: true,
              status: true,
            },
          },
        },
        orderBy: { requestedAt: 'desc' },
      }),
    };
  }
  @Post('payments/refunds') @UseGuards(AuthGuard) async requestRefund(@Req() req: any, @Body() b: any) { const payment = await this.prisma.payment.findUnique({ where: { id: String(b.paymentId || '') }, include:{booking:true} }); if (!payment || payment.userId !== req.user.id) throw new NotFoundException('Payment not found.'); if (payment.status !== 'paid' || payment.booking.status !== 'cancelled') throw new ConflictException('Only paid payments for cancelled bookings can be refunded.'); const amount = Number(b.amountETB ?? payment.totalETB); if (!Number.isFinite(amount) || amount <= 0 || amount > Number(payment.totalETB)) throw new BadRequestException('Invalid refund amount.'); const exists = await this.prisma.refundRequest.findFirst({ where: { paymentId: payment.id, status: { in: ['pending','approved','processed'] } } }); if (exists) throw new ConflictException('A refund request already exists.'); const refund = await this.prisma.refundRequest.create({ data: { paymentId: payment.id, requesterId: req.user.id, amountETB: amount, reason: String(b.reason || '').slice(0,2000) } }); return { message: 'Refund request submitted for finance review. No money has been refunded yet.', refund }; }
  @Patch('payments/refunds')
  @UseGuards(AuthGuard)
  async reviewRefund(@Req() req: any, @Body() b: any) {
    if (isAdministrator(req.user)) {
      if (!hasAdminPermission(req.user, 'payments:verify')) {
        throw new ForbiddenException('Refund review permission required.');
      }
    } else if (!hasPermission(req.user, 'payments:verify')) {
      throw new ForbiddenException();
    }

    const id = String(b.id || b.refundId || '');
    const status = String(b.status || '');

    if (!id || !['approved', 'rejected', 'processed'].includes(status)) {
      throw new BadRequestException('Invalid refund decision.');
    }

    const existing = await this.prisma.refundRequest.findUnique({
      where: { id },
      include: { payment: { include: { booking: true } } },
    });

    if (!existing) {
      throw new NotFoundException('Refund request not found.');
    }

    const organizationId = existing.payment.booking.organizationId;

    if (req.user.role === 'organization_admin') {
      if (!organizationId || !isOrganizationOwner(req.user, organizationId)) {
        throw new ForbiddenException('Refund request is outside your organizations.');
      }
    } else if (
      !isAdministrator(req.user) &&
      organizationId !== req.user.organizationId
    ) {
      throw new ForbiddenException('Refund request is outside your organization.');
    }

    if (existing.status !== 'pending' && existing.status !== 'approved') {
      throw new ConflictException('Refund request has already been reviewed.');
    }

    const providerReference = String(b.providerReference || '').trim();

    if (status === 'processed' && providerReference.length < 3) {
      throw new BadRequestException(
        'A provider refund reference is required before marking a refund processed.',
      );
    }

    const refund = await this.prisma.refundRequest.update({
      where: { id },
      data: {
        status,
        reviewerId: req.user.id,
        reviewedAt: new Date(),
        decisionReason: String(b.reason || '').slice(0, 2000),
        ...(status === 'processed'
          ? { processedAt: new Date(), providerReference }
          : {}),
      },
    });

    return { refund };
  }
}
