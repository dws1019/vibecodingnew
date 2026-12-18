"""앱 아이콘(app.ico) 생성: 보라→핑크 그라데이션 둥근 사각형 위에 도넛 차트."""

from PIL import Image, ImageDraw

S = 512
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))

# 대각선 그라데이션 배경
grad = Image.new("RGBA", (S, S))
top, bottom = (106, 44, 255), (255, 91, 176)
for y in range(S):
    for x in range(0, S, 4):
        t = (x + y) / (2 * S)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,)
        grad.paste(c, (x, y, x + 4, y + 1))
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle((16, 16, S - 16, S - 16), radius=110, fill=255)
img.paste(grad, (0, 0), mask)

# 도넛: 긍정(흰색) 큰 조각 + 부정(빨강) 작은 조각
d = ImageDraw.Draw(img)
box = (96, 96, S - 96, S - 96)
d.pieslice(box, -90, 235, fill=(255, 255, 255, 255))
d.pieslice((box[0] + 10, box[1] - 6, box[2] + 10, box[3] - 6), 240, 266, fill=(255, 84, 112, 255))
d.ellipse((176, 176, S - 176, S - 176), fill=(0, 0, 0, 0))
# 구멍 부분을 배경 그라데이션으로 다시 채우기
hole = Image.new("L", (S, S), 0)
ImageDraw.Draw(hole).ellipse((176, 176, S - 176, S - 176), fill=255)
img.paste(grad, (0, 0), hole)

img.save("app.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
img.save("app_icon.png")
print("app.ico 생성 완료")
