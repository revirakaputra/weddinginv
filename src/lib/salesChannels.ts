export const manualChannels = ["Shopee", "Tokopedia", "TikTok Shop", "WhatsApp", "Instagram", "Direct", "Other"];
export const salesChannels = ["Website", ...manualChannels];

export type ChannelSales = { channel: string; orders: number; revenue: number; fees: number };

export function revenueFor(rows: ChannelSales[], channel: string) {
  return rows.reduce((total, row) => total + (!channel || row.channel === channel ? row.revenue : 0), 0);
}
