import type { Voucher } from './voucher';

export function numberLabel(number: string) {
  return number ? '№ ' + number.replace(/(...)(...)(...)/, '$1 $2 $3') : 'С любовью';
}

// Draw the number locally. Public artwork is identical for every card of a denomination.
export async function picture(voucher: Voucher) {
  const img = new Image();
  img.src = '../gift-assets/' + voucher.amount + '.webp';
  await Promise.all([img.decode(), document.fonts.load('800 56px Manrope','№ 123'),
    document.fonts.load('italic 500 70px "Playfair Display"','С любовью'),
    document.fonts.load('600 38px Manrope','Покажите на кассе')]);
  const c = document.createElement('canvas');
  c.width = 1920;
  c.height = 1080;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Не удалось открыть изображение');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  ctx.fillStyle = '#092f42';
  ctx.textAlign = 'center';
  ctx.font = voucher.number ? '800 57px Manrope, sans-serif' : 'italic 500 70px "Playfair Display", serif';
  ctx.fillText(numberLabel(voucher.number), 1560, voucher.number ? 942 : 975);
  if (voucher.number) {
    ctx.font = '600 38px Manrope, sans-serif';
    ctx.fillText('Покажите на кассе', 1560, 1008);
  }
  return new Promise<string>((resolve, reject) => {
    c.toBlob(blob => blob ? resolve(URL.createObjectURL(blob)) : reject(new Error('Ошибка изображения')), 'image/jpeg', .96);
  });
}
