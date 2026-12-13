# Day 4 — if와 for: 종목별 비중과 이탈 판정

⏱ 1.5시간 | 오늘의 목표: **모든 종목의 비중을 한 번에 계산하고, 목표 비중에서 벗어난 종목을 자동으로 골라내기**

🔁 **복습 30분 (수업 전에)**: [Day 3](day03.md) 연습문제를 답 보지 않고 새 Colab 노트에서 처음부터 다시 풀기. 막히는 곳이 오늘의 진짜 공부 거리입니다.

리밸런싱 업무를 떠올려 보세요. "목표 비중 대비 ±2%p 넘게 벗어난 종목만 매매한다" 같은 규칙이 있죠. 오늘은 그 판단을 코드가 하게 만듭니다.

---

## 1. if: 조건에 따라 다르게 (15분)

```python
weight = 48.5          # 현재 비중
target = 45.0          # 목표 비중
band = 2.0             # 허용 범위 ±2%p

diff = weight - target

if diff > band:
    print("비중 초과 → 매도 필요")
elif diff < -band:
    print("비중 미달 → 매수 필요")
else:
    print("허용 범위 안 → 매매 없음")
```

결과: `비중 초과 → 매도 필요`

**문법 규칙 (중요!)**
- `if 조건:` 끝에 **콜론(`:`)** 필수
- 그 아래 실행할 줄은 **들여쓰기(스페이스 4칸)**. Colab은 엔터 치면 자동으로 들여써 줍니다.
- `elif`는 "그게 아니고 만약", `else`는 "나머지 전부"

| 비교 기호 | 뜻 |
|---|---|
| `>` `<` | 크다, 작다 |
| `>=` `<=` | 크거나 같다, 작거나 같다 |
| `==` | 같다 (`=` 하나는 '담기'였죠!) |
| `!=` | 다르다 |
| `and` `or` `not` | 그리고, 또는, 아니다 |

```python
qty = 0
approved = True
if qty > 0 and approved:
    print("주문 발송")
else:
    print("발송 안 함")
```

---

## 2. for: 하나씩 꺼내서 반복 (20분)

리스트를 반복:
```python
stocks = ["삼성전자", "SK하이닉스", "NAVER"]
for s in stocks:
    print(f"{s} 처리 중...")
```

딕셔너리를 반복할 때는 `.items()`로 키와 값을 같이 꺼냅니다:
```python
portfolio = {"삼성전자": 7500000, "SK하이닉스": 4950000, "NAVER": 3200000}
total = sum(portfolio.values())

for name, value in portfolio.items():
    weight = value / total * 100
    print(f"{name}: {value:,}원 ({weight:.2f}%)")
```

결과:
```
삼성전자: 7,500,000원 (47.92%)
SK하이닉스: 4,950,000원 (31.63%)
NAVER: 3,200,000원 (20.45%)
```

> 🎉 어제 세 줄로 반복하던 계산이 종목이 몇 개든 이 코드 그대로 돌아갑니다. 이게 자동화의 출발점이에요.

---

## 3. for + if: 이탈 종목 골라내기 (15분)

이제 둘을 합칩니다.

```python
portfolio = {"삼성전자": 7500000, "SK하이닉스": 4950000, "NAVER": 3200000}
targets = {"삼성전자": 40.0, "SK하이닉스": 35.0, "NAVER": 25.0}
band = 2.0

total = sum(portfolio.values())
trade_list = []   # 매매가 필요한 종목을 모을 빈 리스트

for name, value in portfolio.items():
    weight = value / total * 100
    diff = weight - targets[name]

    if diff > band:
        action = "매도"
    elif diff < -band:
        action = "매수"
    else:
        action = "유지"

    print(f"{name}: 현재 {weight:.2f}% / 목표 {targets[name]:.1f}% / 차이 {diff:+.2f}%p → {action}")

    if action != "유지":
        trade_list.append(name)

print(f"매매 대상: {trade_list}")
```

결과:
```
삼성전자: 현재 47.92% / 목표 40.0% / 차이 +7.92%p → 매도
SK하이닉스: 현재 31.63% / 목표 35.0% / 차이 -3.37%p → 매수
NAVER: 현재 20.45% / 목표 25.0% / 차이 -4.55%p → 매수
매매 대상: ['삼성전자', 'SK하이닉스', 'NAVER']
```

> 💼 **실무 포인트**: `portfolio`와 `targets`를 같은 키(종목)로 연결했죠. 실무에서 목표 비중표에는 있는데 잔고에는 없는 종목(신규 편입), 잔고에는 있는데 목표에 없는 종목(전량 매도)이 생깁니다. 이런 "예외"를 빠짐없이 처리하는 게 자동화 품질의 핵심입니다. 4주차 pandas `merge`에서 깔끔하게 다룹니다.

---

## 4. 연습문제

**문제 1.** 아래 펀드에서 비중이 **10% 이상**인 종목만 출력하세요. (자산운용사 '동일종목 10% 한도' 점검을 흉내 낸 것입니다.)
```python
portfolio = {"삼성전자": 12000000, "SK하이닉스": 8000000, "NAVER": 5000000,
             "카카오": 3000000, "현대차": 9000000, "LG화학": 63000000}
```

**문제 2.** 위 펀드에서 비중이 가장 큰 종목의 이름과 비중을 for문으로 찾아 출력하세요. (힌트: "지금까지 최대값"을 담을 변수를 하나 만들어 두고, 더 큰 값이 나오면 바꿉니다.)

**문제 3.** 주문 목록에서 수량이 0인 주문은 빼고, 남은 주문 건수와 총 주문 수량을 출력하세요.
```python
orders = {"삼성전자": 30, "SK하이닉스": 0, "NAVER": -12, "카카오": 0, "현대차": 5}
```
> 양수는 매수, 음수는 매도입니다. 총 주문 수량은 매수·매도 구분 없이 절댓값(`abs()`)의 합으로 구하세요.

<details>
<summary>정답 보기</summary>

```python
# 문제 1
portfolio = {"삼성전자": 12000000, "SK하이닉스": 8000000, "NAVER": 5000000,
             "카카오": 3000000, "현대차": 9000000, "LG화학": 63000000}
total = sum(portfolio.values())
for name, value in portfolio.items():
    weight = value / total * 100
    if weight >= 10:
        print(f"⚠️ {name}: {weight:.2f}%")
# → 삼성전자 12.00%, LG화학 63.00%

# 문제 2
max_name = ""
max_weight = 0
for name, value in portfolio.items():
    weight = value / total * 100
    if weight > max_weight:
        max_weight = weight
        max_name = name
print(f"최대 비중: {max_name} {max_weight:.2f}%")   # LG화학 63.00%

# 문제 3
orders = {"삼성전자": 30, "SK하이닉스": 0, "NAVER": -12, "카카오": 0, "현대차": 5}
count = 0
total_qty = 0
for name, qty in orders.items():
    if qty != 0:
        count = count + 1
        total_qty = total_qty + abs(qty)
print(f"주문 {count}건, 총 {total_qty}주")   # 주문 3건, 총 47주
```
</details>

---

## ✅ 오늘의 체크
- [ ] if / elif / else와 들여쓰기 규칙을 안다
- [ ] for로 리스트와 딕셔너리(`.items()`)를 반복할 수 있다
- [ ] 빈 리스트를 만들고 조건에 맞는 것만 `append`할 수 있다
- [ ] 목표 비중 대비 이탈 종목을 코드로 골라낼 수 있다

**다음 시간 예고**: 오늘 만든 코드는 펀드가 바뀔 때마다 복사해서 고쳐야 해요. 함수로 묶어서 "펀드만 넣으면 매매수량이 나오는 계산기"를 만듭니다.
