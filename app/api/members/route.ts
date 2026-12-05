import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import QRCode from "qrcode";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const search = searchParams.get("search") || "";
    const gender = searchParams.get("gender");
    const status = searchParams.get("status");

    if (id) {
      const member = await prisma.member.findUnique({
        where: { id },
        include: {
          subscriptions: {
            include: { plan: true },
            orderBy: { endDate: "desc" },
            take: 5,
          },
          assignedCoach: {
            select: { id: true, name: true, username: true, role: true },
          },
          _count: {
            select: { attendances: true, inBodyRecords: true },
          },
        },
      });

      if (!member) {
        return NextResponse.json({ success: false, error: "المشترك غير موجود" }, { status: 404 });
      }
      return NextResponse.json({ success: true, member });
    }

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
        { memberCode: { contains: search, mode: "insensitive" } },
        { nationalId: { contains: search } },
      ];
    }

    if (gender && gender !== "ALL") {
      where.gender = gender;
    }

    if (status && status !== "ALL") {
      where.status = status;
    }

    const members = await prisma.member.findMany({
      where,
      include: {
        subscriptions: {
          include: { plan: true },
          orderBy: { endDate: "desc" },
          take: 1,
        },
        assignedCoach: {
          select: { id: true, name: true, username: true, role: true },
        },
        _count: {
          select: { attendances: true, inBodyRecords: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, members });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      phone,
      email,
      gender,
      allowedSchedule,
      photoUrl,
      nationalId,
      emergencyPhone,
      birthDate,
      lockerNumber,
      assignedCoachId,
      notes,
      planId,
      paidAmount,
      paymentMethod,
      createdBy,
    } = body;

    if (!name || !phone) {
      return NextResponse.json(
        { success: false, error: "اسم المشترك ورقم الهاتف مطلوبان" },
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim().replace(/\s+/g, "");
    const existing = await prisma.member.findUnique({ where: { phone: cleanPhone } });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "رقم الهاتف هذا مسجل بالفعل لمشترك آخر" },
        { status: 400 }
      );
    }

    const lastMember = await prisma.member.findFirst({
      where: { memberCode: { startsWith: "ZEE-" } },
      orderBy: { memberCode: "desc" },
      select: { memberCode: true },
    });
    let nextNum = 1001;
    if (lastMember?.memberCode) {
      const parsed = parseInt(lastMember.memberCode.replace("ZEE-", ""), 10);
      if (!Number.isNaN(parsed)) nextNum = Math.max(nextNum, parsed + 1);
    }
    const memberCode = `ZEE-${nextNum}`;

    // Generate unique QR token
    const qrPayload = JSON.stringify({
      code: memberCode,
      phone: cleanPhone,
      name: name.trim(),
      gender: gender || "MALE",
      ts: Date.now(),
    });
    const qrCodeDataUrl = await QRCode.toDataURL(qrPayload, {
      margin: 1,
      width: 320,
      color: { dark: "#0f172a", light: "#ffffff" },
    });

    // 1. Create Member
    const member = await prisma.member.create({
      data: {
        memberCode,
        name: name.trim(),
        phone: cleanPhone,
        email: email ? email.trim().toLowerCase() : null,
        gender: gender || "MALE",
        allowedSchedule: allowedSchedule || null,
        photoUrl: photoUrl || null,
        qrCode: qrCodeDataUrl,
        nationalId: nationalId || null,
        emergencyPhone: emergencyPhone || null,
        birthDate: birthDate ? new Date(birthDate) : null,
        lockerNumber: lockerNumber || null,
        assignedCoachId: assignedCoachId || null,
        notes: notes || null,
        status: "ACTIVE",
        isVerified: true,
      },
    });

    // 2. Attach Subscription if planId provided
    if (planId) {
      const plan = await prisma.plan.findUnique({ where: { id: planId } });
      if (plan) {
        const startDate = new Date();
        const endDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
        const actualPaid = paidAmount !== undefined ? Number(paidAmount) : plan.price;
        const remaining = Math.max(0, plan.price - actualPaid);

        await prisma.subscription.create({
          data: {
            memberId: member.id,
            planId: plan.id,
            startDate,
            endDate,
            price: plan.price,
            paidAmount: actualPaid,
            remainingAmount: remaining,
            status: "ACTIVE",
          },
        });

        // Record in Treasury
        if (actualPaid > 0) {
          await prisma.treasuryTransaction.create({
            data: {
              type: "IN",
              category: "SUBSCRIPTION",
              amount: actualPaid,
              description: `اشتراك جديد (${plan.name}) — ${member.name}`,
              reference: member.memberCode,
              paymentMethod: paymentMethod || "CASH",
              createdBy: createdBy || "reception",
            },
          });
        }
      }
    }

    return NextResponse.json({ success: true, member });
  } catch (error: any) {
    console.error("Create Member Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
      name,
      phone,
      email,
      gender,
      allowedSchedule,
      photoUrl,
      nationalId,
      emergencyPhone,
      lockerNumber,
      assignedCoachId,
      notes,
      status,
      // Subscription action (RENEW / FREEZE / UNFREEZE / COLLECT_DUE / SEND_REMINDER)
      action,
      planId,
      paidAmount,
      paymentMethod,
      freezeDays,
      subscriptionId,
      reminderMessage,
      createdBy,
    } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف المشترك مطلوب" }, { status: 400 });
    }

    // 1. FREEZE ACTION
    if (action === "FREEZE") {
      const latestSub = await prisma.subscription.findFirst({
        where: { memberId: id, status: "ACTIVE" },
        include: { plan: true },
        orderBy: { endDate: "desc" },
      });

      if (!latestSub) {
        return NextResponse.json({ success: false, error: "لا يوجد اشتراك نشط لتجميده" }, { status: 400 });
      }

      const daysToFreeze = Number(freezeDays) || 7;
      const newEndDate = new Date(latestSub.endDate.getTime() + daysToFreeze * 24 * 60 * 60 * 1000);

      await prisma.subscription.update({
        where: { id: latestSub.id },
        data: {
          status: "FROZEN",
          freezeStartDate: new Date(),
          freezeEndDate: new Date(Date.now() + daysToFreeze * 24 * 60 * 60 * 1000),
          freezeDaysUsed: latestSub.freezeDaysUsed + daysToFreeze,
          endDate: newEndDate,
        },
      });

      await prisma.member.update({
        where: { id },
        data: { status: "FROZEN" },
      });

      return NextResponse.json({ success: true, message: `تم تجميد الاشتراك بنجاح لمدة ${daysToFreeze} يوم` });
    }

    // 2. UNFREEZE ACTION
    if (action === "UNFREEZE") {
      const latestSub = await prisma.subscription.findFirst({
        where: { memberId: id, status: "FROZEN" },
        orderBy: { endDate: "desc" },
      });

      if (latestSub) {
        await prisma.subscription.update({
          where: { id: latestSub.id },
          data: { status: "ACTIVE", freezeEndDate: new Date() },
        });
      }

      await prisma.member.update({
        where: { id },
        data: { status: "ACTIVE" },
      });

      return NextResponse.json({ success: true, message: "تم إلغاء التجميد وتفعيل العضوية" });
    }

    // 3. RENEW SUBSCRIPTION
    if (action === "RENEW" && planId) {
      const plan = await prisma.plan.findUnique({ where: { id: planId } });
      if (!plan) {
        return NextResponse.json({ success: false, error: "الباقة غير موجودة" }, { status: 404 });
      }

      const member = await prisma.member.findUnique({ where: { id } });
      const startDate = new Date();
      const endDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
      const actualPaid = paidAmount !== undefined ? Number(paidAmount) : plan.price;
      const remaining = Math.max(0, plan.price - actualPaid);
      const method = paymentMethod || "CASH";

      const newSub = await prisma.$transaction(async (tx) => {
        const createdSub = await tx.subscription.create({
          data: {
            memberId: id,
            planId: plan.id,
            startDate,
            endDate,
            price: plan.price,
            paidAmount: actualPaid,
            remainingAmount: remaining,
            status: "ACTIVE",
          },
        });

        await tx.member.update({
          where: { id },
          data: {
            status: "ACTIVE",
            ...(allowedSchedule !== undefined && { allowedSchedule }),
          },
        });

        if (actualPaid > 0) {
          await tx.treasuryTransaction.create({
            data: {
              type: "IN",
              category: "SUBSCRIPTION",
              amount: actualPaid,
              description: `تجديد اشتراك (${plan.name}) — ${member?.name}`,
              reference: member?.memberCode || id,
              paymentMethod: method,
              createdBy: createdBy || "reception",
            },
          });
        }

        return createdSub;
      });

      return NextResponse.json({ success: true, message: "تم تجديد الاشتراك بنجاح", subscription: newSub });
    }

    // 3b. COLLECT REMAINING SUBSCRIPTION DUE
    if (action === "COLLECT_DUE") {
      const collectAmount = Number(paidAmount);
      if (!collectAmount || collectAmount <= 0) {
        return NextResponse.json({ success: false, error: "برجاء إدخال مبلغ تحصيل صحيح" }, { status: 400 });
      }

      const targetSub = subscriptionId
        ? await prisma.subscription.findUnique({ where: { id: subscriptionId }, include: { plan: true } })
        : await prisma.subscription.findFirst({
            where: { memberId: id, remainingAmount: { gt: 0 } },
            include: { plan: true },
            orderBy: { endDate: "desc" },
          });

      if (!targetSub) {
        return NextResponse.json({ success: false, error: "لا توجد مستحقات متبقية على اشتراك هذا العضو" }, { status: 404 });
      }

      const member = await prisma.member.findUnique({ where: { id } });
      const actualCollected = Math.min(collectAmount, targetSub.remainingAmount);
      const newPaid = targetSub.paidAmount + actualCollected;
      const newRemaining = Math.max(0, targetSub.remainingAmount - actualCollected);
      const method = paymentMethod || "CASH";

      const updatedSub = await prisma.$transaction(async (tx) => {
        const sub = await tx.subscription.update({
          where: { id: targetSub.id },
          data: {
            paidAmount: newPaid,
            remainingAmount: newRemaining,
          },
        });

        await tx.treasuryTransaction.create({
          data: {
            type: "IN",
            category: "SUBSCRIPTION",
            amount: actualCollected,
            description: `تحصيل باقي اشتراك (${targetSub.plan?.name || "عضوية"}) — ${member?.name}`,
            reference: member?.memberCode || id,
            paymentMethod: method,
            createdBy: createdBy || "reception",
          },
        });

        return sub;
      });

      return NextResponse.json({
        success: true,
        message: `تم تحصيل ${actualCollected} ج.م بنجاح وترحيلها للخزينة`,
        subscription: updatedSub,
      });
    }

    // 3c. SEND SUBSCRIPTION / SCHEDULE REMINDER TO MEMBER PORTAL CHAT
    if (action === "SEND_REMINDER") {
      const member = await prisma.member.findUnique({
        where: { id },
        include: {
          subscriptions: {
            include: { plan: true },
            orderBy: { endDate: "desc" },
            take: 1,
          },
        },
      });
      if (!member) {
        return NextResponse.json({ success: false, error: "المشترك غير موجود" }, { status: 404 });
      }

      const sub = member.subscriptions[0];
      const defaultMsg = (() => {
        if (!sub) return `مرحباً يا بطل ${member.name}، نذكّرك بتفعيل باقة اشتراكك في ZEE GYM للاستمتاع بالتدريب ومواعيدك.`;
        const endStr = new Date(sub.endDate).toLocaleDateString("ar-EG");
        const daysLeft = Math.ceil((new Date(sub.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        const parts: string[] = [];
        if (daysLeft <= 0) {
          parts.push(`🔔 تنبيه اشتراك: انتهى اشتراكك في باقة (${sub.plan?.name || "الجيم"}) بتاريخ ${endStr}. ننتظرك للتجديد في الاستقبال.`);
        } else {
          parts.push(`🔔 تنبيه موعد اشتراك: باقي ${daysLeft} يوم على انتهاء اشتراكك في باقة (${sub.plan?.name || "الجيم"}) بتاريخ ${endStr}.`);
        }
        if (sub.remainingAmount > 0) {
          parts.push(`💰 يوجد مبلغ متبقي على الاشتراك قدره ${sub.remainingAmount} ج.م برجاء سداده في الاستقبال.`);
        }
        if (member.allowedSchedule) {
          parts.push(`📅 مواعيدك المعتمدة: ${member.allowedSchedule}`);
        }
        return parts.join(" ");
      })();

      const msg = await prisma.chatMessage.create({
        data: {
          senderType: "STAFF",
          senderId: createdBy || "admin",
          receiverType: "MEMBER",
          receiverId: member.id,
          memberId: member.id,
          content: (reminderMessage && reminderMessage.trim()) || defaultMsg,
        },
      });

      return NextResponse.json({
        success: true,
        message: "تم إرسال التنبيه إلى بوابة المشترك بنجاح",
        chatMessage: msg,
      });
    }

    // 4. GENERAL MEMBER UPDATE
    const updated = await prisma.member.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(phone && { phone: phone.trim().replace(/\s+/g, "") }),
        ...(email !== undefined && { email: email ? email.trim().toLowerCase() : null }),
        ...(gender && { gender }),
        ...(allowedSchedule !== undefined && { allowedSchedule }),
        ...(photoUrl !== undefined && { photoUrl }),
        ...(nationalId !== undefined && { nationalId }),
        ...(emergencyPhone !== undefined && { emergencyPhone }),
        ...(lockerNumber !== undefined && { lockerNumber }),
        ...(assignedCoachId !== undefined && { assignedCoachId: assignedCoachId || null }),
        ...(notes !== undefined && { notes }),
        ...(status && { status }),
      },
    });

    return NextResponse.json({ success: true, member: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف المشترك مطلوب للحذف" }, { status: 400 });
    }

    await prisma.member.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "تم حذف المشترك وكافة بياناته بنجاح" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
