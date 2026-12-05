import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "50");
    const memberId = searchParams.get("memberId");

    if (memberId) {
      const memberHistory = await prisma.attendance.findMany({
        where: { memberId },
        orderBy: { checkInTime: "desc" },
        take: limit,
      });
      return NextResponse.json({
        success: true,
        checkIns: memberHistory,
      });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayCheckIns = await prisma.attendance.findMany({
      where: {
        checkInTime: { gte: todayStart },
      },
      include: {
        member: {
          select: {
            id: true,
            name: true,
            memberCode: true,
            photoUrl: true,
            gender: true,
            phone: true,
            lockerNumber: true,
          },
        },
      },
      orderBy: { checkInTime: "desc" },
      take: limit,
    });

    const totalToday = await prisma.attendance.count({
      where: { checkInTime: { gte: todayStart } },
    });

    return NextResponse.json({
      success: true,
      totalToday,
      checkIns: todayCheckIns,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { qrData, memberCode, phone, checkedByName } = body;

    let memberQuery: any = {};

    if (qrData) {
      try {
        const parsed = JSON.parse(qrData);
        if (parsed.code) memberQuery = { memberCode: parsed.code };
        else if (parsed.phone) memberQuery = { phone: parsed.phone };
      } catch {
        // Raw string matching
        memberQuery = {
          OR: [
            { memberCode: qrData.trim() },
            { phone: qrData.trim() },
            { qrCode: qrData.trim() },
          ],
        };
      }
    } else if (memberCode) {
      memberQuery = { memberCode: memberCode.trim() };
    } else if (phone) {
      memberQuery = { phone: phone.trim().replace(/\s+/g, "") };
    } else {
      return NextResponse.json(
        { success: false, error: "برجاء مسح الـ QR أو إدخال كود المشترك" },
        { status: 400 }
      );
    }

    const member = await prisma.member.findFirst({
      where: memberQuery,
      include: {
        subscriptions: {
          include: { plan: true },
          orderBy: { endDate: "desc" },
          take: 1,
        },
        assignedCoach: {
          select: { name: true, phone: true },
        },
      },
    });

    if (!member) {
      return NextResponse.json({
        success: false,
        valid: false,
        status: "NOT_FOUND",
        message: "❌ المشترك غير مسجل في قاعدة البيانات",
      });
    }

    const latestSub = member.subscriptions[0];
    const now = new Date();

    // 1. Check if has subscriptions
    if (!latestSub) {
      return NextResponse.json({
        success: false,
        valid: false,
        status: "NO_SUBSCRIPTION",
        member,
        message: "⚠️ لا يوجد أي اشتراك مسجل لهذا المشترك!",
      });
    }

    // 2. Check if Frozen
    if (latestSub.status === "FROZEN" || member.status === "FROZEN") {
      return NextResponse.json({
        success: false,
        valid: false,
        status: "FROZEN",
        member,
        planName: latestSub.plan.name,
        message: `❄️ اشتراك المشترك مجمّد حتى تاريخ ${latestSub.freezeEndDate ? new Date(latestSub.freezeEndDate).toLocaleDateString("ar-EG") : "غير محدد"}`,
      });
    }

    // 3. Check if Expired
    if (new Date(latestSub.endDate) < now || latestSub.status === "EXPIRED") {
      const expiredDays = Math.ceil((now.getTime() - new Date(latestSub.endDate).getTime()) / (1000 * 60 * 60 * 24));
      return NextResponse.json({
        success: false,
        valid: false,
        status: "EXPIRED",
        member,
        planName: latestSub.plan.name,
        expiredDays,
        message: `⛔ الاشتراك منتهي منذ ${expiredDays} يوم (تاريخ الانتهاء: ${new Date(latestSub.endDate).toLocaleDateString("ar-EG")})`,
      });
    }

    // 4. Valid Active Subscription! Log Attendance
    const daysRemaining = Math.max(0, Math.ceil((new Date(latestSub.endDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

    const gymSettings = await prisma.gymSettings.findUnique({
      where: { id: "default-settings" },
    });
    let genderScheduleList: any[] = [];
    try {
      if (gymSettings) {
        genderScheduleList = JSON.parse(
          member.gender === "FEMALE" ? gymSettings.womenSchedule : gymSettings.menSchedule
        );
      }
    } catch {}

    const alertWarnings: string[] = [];
    if (daysRemaining <= 5) {
      alertWarnings.push(
        daysRemaining === 0
          ? "تنبيه: اليوم هو آخر يوم في الاشتراك — برجاء التذكير بالتجديد"
          : `تنبيه: الاشتراك ينتهي خلال ${daysRemaining} يوم (${new Date(latestSub.endDate).toLocaleDateString("ar-EG")})`
      );
    }
    if (latestSub.remainingAmount > 0) {
      alertWarnings.push(`متبقي على المشترك ${latestSub.remainingAmount} ج.م من قيمة الاشتراك`);
    }

    const attendance = await prisma.attendance.create({
      data: {
        memberId: member.id,
        checkInTime: now,
        method: qrData ? "QR_SCAN" : "MANUAL",
        checkedByName: checkedByName || "الاستقبال",
        notes: `دخول ناجح — باقة: ${latestSub.plan.name}`,
      },
    });

    return NextResponse.json({
      success: true,
      valid: true,
      status: "ACTIVE",
      message: `✅ أهلاً بك في ZEE GYM! تم تسجيل الحضور بنجاح`,
      alertWarnings,
      member: {
        id: member.id,
        name: member.name,
        memberCode: member.memberCode,
        phone: member.phone,
        gender: member.gender,
        allowedSchedule: member.allowedSchedule,
        photoUrl: member.photoUrl,
        lockerNumber: member.lockerNumber,
        assignedCoach: member.assignedCoach?.name || "كابتن الصالة العام",
      },
      genderScheduleList,
      plan: {
        name: latestSub.plan.name,
        daysRemaining,
        startDate: latestSub.startDate,
        endDate: latestSub.endDate,
        price: latestSub.price,
        paidAmount: latestSub.paidAmount,
        remainingAmount: latestSub.remainingAmount,
      },
      checkInTime: attendance.checkInTime,
    });
  } catch (error: any) {
    console.error("Attendance Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
