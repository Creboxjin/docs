# Day 5 — 함수: 매매수량 계산기 만들기

⏱ 1.5시간 | 오늘의 목표: **"잔고와 목표 비중을 넣으면 종목별 매매수량이 나오는" 함수 만들기**

🔁 **복습 30분 (수업 전에)**: [Day 4](day04.md) 연습문제를 답 보지 않고 새 Colab 노트에서 처음부터 다시 풀기. 막히는 곳이 오늘의 진짜 공부 거리입니다.

엑셀에서 같은 수식을 이 시트, 저 시트에 복사하다가 한 군데만 고쳐서 숫자가 어긋난 경험 있으시죠? 함수는 **계산 규칙을 한 곳에 정의하고, 필요할 때 이름으로 불러 쓰는 것**입니다. 규칙을 고칠 때도 한 곳만 고치면 됩니다.

---

## 1. 함수 기본 (15분)

```python
def calc_value(qty, price):
    value = qty * price
    return value

v = calc_value(100, 75000)
print(v)                        # 7500000
print(calc_value(30, 165000))   # 4950000
```

| 부분 | 뜻 |
|---|---|
| `def` | "함수를 정의한다" |
| `calc_value` | 함수 이름 (동사로 짓는 습관을 들이세요: calc, get, make, check) |
| `(qty, price)` | 입력값 (매개변수) |
| `return` | 결과를 돌려줌. 이 값이 `v`에 담김 |

> ⚠️ `print`와 `return`은 다릅니다. `print`는 화면에 보여주기만 하고, `return`은 값을 돌려줘서 **다음 계산에 쓸 수 있게** 합니다. 자동화에서는 거의 항상 `return`이 필요해요.

**기본값이 있는 매개변수:**
```python
def check_deviation(weight, target, band=2.0):
    diff = weight - target
    if diff > band:
        return "매도"
    elif diff < -band:
        return "매수"
    return "유지"

print(check_deviation(47.92, 40))           # 매도 (band는 기본값 2.0)
print(check_deviation(41.5, 40))            # 유지
print(check_deviation(41.5, 40, band=1.0))  # 매도 (band를 1.0으로 바꿈)
```

---

## 2. 비중 계산 함수: 딕셔너리를 받아 딕셔너리를 돌려주기 (15분)

```python
def calc_weights(portfolio):
    total = sum(portfolio.values())
    weights = {}
    for name, value in portfolio.items():
        weights[name] = value / total * 100
    return weights

portfolio = {"삼성전자": 7500000, "SK하이닉스": 4950000, "NAVER": 3200000}
w = calc_weights(portfolio)
print(w)
print(f"삼성전자 비중: {w['삼성전자']:.2f}%")
```

> 💡 f-string 안에서 딕셔너리 키를 쓸 때는 바깥 따옴표(`"`)와 다른 따옴표(`'`)를 쓰세요.

---

## 3. 핵심: 매매수량 계산 함수 (20분)

리밸런싱 매매수량 공식:

```text
목표금액   = 총자산 × 목표비중
차이금액   = 목표금액 − 현재평가금액
매매수량   = 차이금액 ÷ 현재가   (소수점 버림)
```

양수면 매수, 음수면 매도입니다.

```python
def calc_order_qty(current_value, target_weight, total_value, price):
    target_value = total_value * target_weight / 100
    diff_value = target_value - current_value
    qty = int(diff_value / price)
    return qty
```

**왜 `//`가 아니라 `int()`를 썼을까요?** 매도일 때 차이가 생깁니다.

```python
print(-16.53 // 1)     # -17.0  ← 더 큰 쪽으로 내림 (17주 매도)
print(int(-16.53))     # -16    ← 0 쪽으로 버림 (16주 매도)
```

`//`를 쓰면 매도 수량이 1주 더 많아져서 목표보다 더 팔게 됩니다. `int()`는 매수든 매도든 **0 쪽으로 버려서 항상 덜 사고 덜 팝니다.** 의도하지 않은 초과 매매를 막는 안전한 방향이에요.

> 💼 **실무 포인트**: 이런 "반올림 정책"은 회사마다 다를 수 있어요. 면접에서 "매도 수량은 0 방향으로 버림 처리해 초과 매도를 막았다"라고 설명하면 실무 이해도를 보여줄 수 있습니다.

**전체 펀드에 적용:**
```python
holdings = {
    "삼성전자":   {"qty": 100, "price": 75000},
    "SK하이닉스": {"qty": 30,  "price": 165000},
    "NAVER":      {"qty": 16,  "price": 200000},
}
targets = {"삼성전자": 40.0, "SK하이닉스": 35.0, "NAVER": 25.0}

# 1) 평가금액 계산
values = {}
for name, h in holdings.items():
    values[name] = calc_value(h["qty"], h["price"])
total = sum(values.values())

# 2) 종목별 매매수량
for name, h in holdings.items():
    qty = calc_order_qty(values[name], targets[name], total, h["price"])
    if qty > 0:
        print(f"{name}: {qty}주 매수")
    elif qty < 0:
        print(f"{name}: {abs(qty)}주 매도")
    else:
        print(f"{name}: 매매 없음")
```

결과:
```
삼성전자: 16주 매도
SK하이닉스: 3주 매수
NAVER: 3주 매수
```

---

## 4. 연습문제

**문제 1.** 쉼표가 들어간 금액 문자열을 숫자로 바꾸는 함수 `to_number(text)`를 만드세요. 앞뒤 공백도 지워야 합니다.
```python
print(to_number(" 1,234,000 "))   # 1234000
```

**문제 2.** 포트폴리오(딕셔너리)와 한도(기본값 10)를 받아서, 한도를 넘는 종목 이름의 **리스트를 돌려주는** 함수 `check_limit(portfolio, limit=10)`를 만드세요. 위 2번에서 만든 `calc_weights`를 함수 안에서 불러 써도 됩니다.
```python
portfolio = {"A": 50, "B": 30, "C": 8, "D": 12}
print(check_limit(portfolio))            # ['A', 'B', 'D']
print(check_limit(portfolio, limit=20))  # ['A', 'B']
```

**문제 3.** 매수 수량을 계산했는데 현금이 부족할 수 있습니다. 현금과 현재가, 원하는 수량을 받아서 **실제로 살 수 있는 수량**을 돌려주는 함수 `limit_by_cash(cash, price, want_qty)`를 만드세요. 원하는 수량만큼 살 돈이 있으면 그대로, 부족하면 살 수 있는 최대 수량을 돌려줍니다.
```python
print(limit_by_cash(1000000, 75000, 10))   # 10  (750,000원이면 충분)
print(limit_by_cash(500000, 75000, 10))    # 6   (500,000원으로 최대 6주)
```

<details>
<summary>정답 보기</summary>

```python
# 문제 1
def to_number(text):
    return int(text.strip().replace(",", ""))

print(to_number(" 1,234,000 "))   # 1234000

# 문제 2
def calc_weights(portfolio):
    total = sum(portfolio.values())
    weights = {}
    for name, value in portfolio.items():
        weights[name] = value / total * 100
    return weights

def check_limit(portfolio, limit=10):
    weights = calc_weights(portfolio)
    over = []
    for name, w in weights.items():
        if w > limit:
            over.append(name)
    return over

portfolio = {"A": 50, "B": 30, "C": 8, "D": 12}
print(check_limit(portfolio))            # ['A', 'B', 'D']
print(check_limit(portfolio, limit=20))  # ['A', 'B']

# 문제 3
def limit_by_cash(cash, price, want_qty):
    max_qty = cash // price
    if want_qty <= max_qty:
        return want_qty
    return max_qty

print(limit_by_cash(1000000, 75000, 10))   # 10
print(limit_by_cash(500000, 75000, 10))    # 6
```

> 문제 3은 `return min(want_qty, cash // price)` 한 줄로도 됩니다. `min()`은 둘 중 작은 값을 돌려줍니다.
</details>

---

## ✅ 오늘의 체크
- [ ] `def`, 매개변수, `return`으로 함수를 만들 수 있다
- [ ] `print`와 `return`의 차이를 설명할 수 있다
- [ ] 매매수량 공식(목표금액 − 현재금액 ÷ 현재가)을 코드로 쓸 수 있다
- [ ] 매도 수량에 `//` 대신 `int()`를 쓰는 이유를 안다

**내일(토요일)**: 이번 주에 배운 걸 전부 합쳐서 **현금까지 고려한 리밸런싱 계산기**를 처음부터 만들어 봅니다.
