import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { category: "asc" },
    });

    const recentSales = await prisma.sale.findMany({
      include: {
        member: { select: { name: true, memberCode: true } },
        items: { include: { product: { select: { name: true, category: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json({ success: true, products, recentSales });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

async function generateNextSaleNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const prefix = `SALE-${datePart}-`;
  const lastSale = await prisma.sale.findFirst({
    where: { saleNumber: { startsWith: prefix } },
    orderBy: { saleNumber: "desc" },
    select: { saleNumber: true },
  });

  let nextSeq = 1001;
  if (lastSale?.saleNumber) {
    const tail = parseInt(lastSale.saleNumber.slice(prefix.length), 10);
    if (!Number.isNaN(tail)) {
      nextSeq = Math.max(nextSeq, tail + 1);
    }
  }
  return `${prefix}${nextSeq}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { items, memberId, paymentMethod, paidAmount, cashierName } = body;

    if (!items || !items.length) {
      return NextResponse.json({ success: false, error: "السلة فارغة" }, { status: 400 });
    }

    const total = items.reduce(
      (sum: number, it: { quantity: number; unitPrice: number }) =>
        sum + Number(it.quantity) * Number(it.unitPrice),
      0
    );

    const actualPaid = paidAmount !== undefined ? Number(paidAmount) : total;
    const method = paymentMethod || "CASH";
    const cashier = cashierName || "الكاشير";

    let sale: any = null;
    let lastError: any = null;

    for (let attempt = 0; attempt < 4; attempt++) {
      const candidateNumber =
        attempt === 0
          ? await generateNextSaleNumber()
          : `SALE-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;

      try {
        sale = await prisma.$transaction(async (tx) => {
          const createdSale = await tx.sale.create({
            data: {
              saleNumber: candidateNumber,
              memberId: memberId || null,
              total,
              paidAmount: actualPaid,
              paymentMethod: method,
              cashierName: cashier,
              items: {
                create: items.map((it: { productId: string; quantity: number; unitPrice: number }) => ({
                  productId: it.productId,
                  quantity: Number(it.quantity),
                  unitPrice: Number(it.unitPrice),
                  total: Number(it.quantity) * Number(it.unitPrice),
                })),
              },
            },
            include: { items: true },
          });

          await Promise.all([
            ...items.map((it: { productId: string; quantity: number }) =>
              tx.product.update({
                where: { id: it.productId },
                data: {
                  stockQuantity: {
                    decrement: Number(it.quantity),
                  },
                },
              })
            ),
            ...(actualPaid > 0
              ? [
                  tx.treasuryTransaction.create({
                    data: {
                      type: "IN",
                      category: "POS_SALE",
                      amount: actualPaid,
                      description: `مبيعات بار ومكملات — فاتورة ${candidateNumber}`,
                      reference: candidateNumber,
                      paymentMethod: method,
                      createdBy: cashier,
                    },
                  }),
                ]
              : []),
          ]);

          return createdSale;
        });
        break;
      } catch (err: any) {
        lastError = err;
        if (err?.code === "P2002" && attempt < 3) {
          continue;
        }
        throw err;
      }
    }

    if (!sale) {
      throw lastError || new Error("تعذر إنشاء الفاتورة");
    }

    return NextResponse.json({ success: true, sale });
  } catch (error: any) {
    console.error("POS Sale Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
