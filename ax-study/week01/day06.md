# Day 6 (토) — 주말 과제: 3종목 리밸런싱 계산기

⏱ 2시간 | 이번 주에 배운 변수, 자료형, 딕셔너리, if·for, 함수를 **전부** 합쳐서 하나의 프로그램을 만듭니다.

> 이 과제가 6주차 "리밸런싱 주문지 생성기"와 15주차 최종 포트폴리오의 씨앗입니다. 완벽하지 않아도 괜찮으니 끝까지 돌아가게 만드는 것이 목표예요.

---

## 상황

당신은 운용지원 담당자입니다. 운용역이 **가상성장펀드**의 리밸런싱을 요청했습니다.

**잔고 (현재가 기준)**

| 종목코드 | 종목명 | 보유수량 | 현재가 |
|---|---|---|---|
| 005930 | 삼성전자 | 120 | 75,000 |
| 000660 | SK하이닉스 | 20 | 165,000 |
| 035420 | NAVER | 15 | 200,000 |

**현금**: 1,000,000원

**목표 비중**: 삼성전자 45%, SK하이닉스 30%, NAVER 20%, 현금 5%

**운용 규칙**
- 목표 비중 대비 **±2%p 이내**면 매매하지 않는다
- 매매수량은 0 방향으로 소수점 버림 (`int()`)
- 매도를 먼저 하고, 매도 대금을 포함한 현금으로 매수한다
- 수수료와 세금은 무시한다

---

## 만들어야 할 출력

```
=== 가상성장펀드 리밸런싱 ===
총자산: 16,300,000원 (현금 1,000,000원 포함)

[현재 비중]
삼성전자 (005930): 55.21% / 목표 45.0% → 매도
SK하이닉스 (000660): 20.25% / 목표 30.0% → 매수
NAVER (035420): 18.40% / 목표 20.0% → 유지

[주문지]
매도 삼성전자 22주 (1,650,000원)
매수 SK하이닉스 9주 (1,485,000원)

매매 후 예상 현금: 1,165,000원 (7.15%)
```

---

## 단계별 힌트 (막히면 하나씩 열어 보세요)

<details>
<summary>힌트 1: 데이터를 어떻게 담을까?</summary>

종목코드를 키로 하는 "딕셔너리 안의 딕셔너리"를 쓰세요.
```python
fund_name = "가상성장펀드"
cash = 1000000
holdings = {
    "005930": {"name": "삼성전자", "qty": 120, "price": 75000, "target": 45.0},
    # 나머지 두 종목...
}
band = 2.0
```
목표 비중을 잔고와 같은 딕셔너리에 넣으면 따로 관리할 필요가 없어요.
</details>

<details>
<summary>힌트 2: 총자산은?</summary>

종목별 평가금액을 for문으로 더한 뒤 현금을 더하세요. **비중 계산의 분모에 현금이 포함되어야 합니다.**
</details>

<details>
<summary>힌트 3: 매도를 먼저 처리하려면?</summary>

for문을 두 번 돌리세요. 첫 번째 for에서는 매도만 처리하고 현금을 늘립니다. 두 번째 for에서 매수를 처리하고 현금을 줄입니다. 매수할 때는 Day 5의 `limit_by_cash`로 현금 범위 안에서만 사세요.
</details>

<details>
<summary>힌트 4: '유지' 종목은 어떻게 건너뛸까?</summary>

Day 5의 `check_deviation` 함수 결과가 `"유지"`면 매매수량을 계산하지 않고 넘어가면 됩니다. (`continue`를 쓰면 for문의 다음 차례로 바로 넘어갑니다.)
</details>

---

## 정답 코드

<details>
<summary>정답 보기 (스스로 끝까지 해 본 뒤 비교해 보세요)</summary>

```python
# ===== 1. 함수 =====
def calc_value(qty, price):
    return qty * price

def check_deviation(weight, target, band=2.0):
    diff = weight - target
    if diff > band:
        return "매도"
    elif diff < -band:
        return "매수"
    return "유지"

def calc_order_qty(current_value, target_weight, total_value, price):
    target_value = total_value * target_weight / 100
    diff_value = target_value - current_value
    return int(diff_value / price)

def limit_by_cash(cash, price, want_qty):
    return min(want_qty, cash // price)


# ===== 2. 데이터 =====
fund_name = "가상성장펀드"
cash = 1000000
band = 2.0
holdings = {
    "005930": {"name": "삼성전자",   "qty": 120, "price": 75000,  "target": 45.0},
    "000660": {"name": "SK하이닉스", "qty": 20,  "price": 165000, "target": 30.0},
    "035420": {"name": "NAVER",      "qty": 15,  "price": 200000, "target": 20.0},
}


# ===== 3. 총자산과 비중 =====
stock_total = 0
for code, h in holdings.items():
    h["value"] = calc_value(h["qty"], h["price"])
    stock_total = stock_total + h["value"]
total = stock_total + cash

print(f"=== {fund_name} 리밸런싱 ===")
print(f"총자산: {total:,}원 (현금 {cash:,}원 포함)")
print()
print("[현재 비중]")
for code, h in holdings.items():
    h["weight"] = h["value"] / total * 100
    h["action"] = check_deviation(h["weight"], h["target"], band)
    print(f"{h['name']} ({code}): {h['weight']:.2f}% / 목표 {h['target']:.1f}% → {h['action']}")


# ===== 4. 주문 계산: 매도 먼저, 그다음 매수 =====
print()
print("[주문지]")
for code, h in holdings.items():
    if h["action"] != "매도":
        continue
    qty = calc_order_qty(h["value"], h["target"], total, h["price"])
    sell_qty = abs(qty)
    amount = sell_qty * h["price"]
    cash = cash + amount
    print(f"매도 {h['name']} {sell_qty}주 ({amount:,}원)")

for code, h in holdings.items():
    if h["action"] != "매수":
        continue
    want = calc_order_qty(h["value"], h["target"], total, h["price"])
    buy_qty = limit_by_cash(cash, h["price"], want)
    amount = buy_qty * h["price"]
    cash = cash - amount
    print(f"매수 {h['name']} {buy_qty}주 ({amount:,}원)")
    if buy_qty < want:
        print(f"  ⚠️ 현금 부족: {want}주 중 {buy_qty}주만 주문")

print()
print(f"매매 후 예상 현금: {cash:,}원 ({cash / total * 100:.2f}%)")
```
</details>

---

## 더 해 보기 (선택)

시간이 남으면 하나씩 도전해 보세요.

1. `band`를 `1.0`으로 바꾸면 결과가 어떻게 달라지나요? NAVER도 매매 대상이 되나요?
2. 현금을 `100,000`원으로 줄여 보세요. 그래도 문제없이 돌아가나요? 매도 대금 덕분에 매수가 가능한가요?
3. 종목을 하나 더 추가해 보세요 (예: 현대차 `005380`, 8주, 250,000원, 목표 10%). 다른 종목 목표 비중도 합이 95%가 되게 조정해야 합니다. **코드는 데이터 부분만 고치면 되나요?** 그렇다면 잘 만든 것입니다.

> 💼 **실무 포인트**: 실제로는 매도 대금이 T+2에 결제되기 때문에, 당일 매수 재원으로 바로 쓸 수 있는지는 회사의 결제·증거금 정책에 따라 다릅니다. 이런 질문을 스스로 던지는 것이 실무 경력자의 강점이에요. 메모해 두고 면접 소재로 쓰세요.

---

## ✅ 1주차 완료 체크
- [ ] 정답과 같은 출력이 나오는 계산기를 직접 완성했다
- [ ] 데이터만 바꾸면 다른 펀드에도 쓸 수 있다는 걸 확인했다
- [ ] 막혔던 부분과 질문을 메모했다 → 다음 시간에 Claude에게 물어보세요

**2주차 예고**: 날짜 다루기를 배웁니다. "오늘 매수하면 결제일은 언제?"처럼 영업일과 T+2 결제일을 계산하고, 에러 메시지 읽는 법도 익힙니다. 3주차부터는 **pandas**로 실제 엑셀 파일에서 잔고를 읽어 옵니다.
