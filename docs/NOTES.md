# 학습 메모

## 스크립트 로딩 방식 — `defer` / `async` / 옵션 없음 (M1-4a)

### 전제

- 브라우저는 HTML을 위에서 아래로 읽으며 화면을 만든다 (**파싱**)
- `<script src="...">`를 만나면 **다운로드**(파일 받기)와 **실행**(코드 돌리기) 두 단계가 필요하다
- **HTML 파싱과 JS 실행은 동시에 할 수 없다.** 다만 다운로드는 네트워크가 하므로 파싱과 병행 가능하다
- `defer` / `async`는 **`src`가 있는 외부 스크립트에만** 적용된다. 인라인 스크립트에는 효과가 없다

### 세 가지 동작

**옵션 없음** — 파싱 중 스크립트 태그를 만나면 파싱이 멈추고, 다운로드 후 실행한다. 파일이 크거나 네트워크가 느리면 사용자는 화면이 멈춘 것처럼 느낀다.

**async** — 다운로드를 네트워크에 맡기고 파싱은 계속한다. 다운로드가 끝나면 **그 즉시** 파싱을 멈추고 실행한다. 파일이 여러 개면 **먼저 받아진 것부터** 실행되므로 순서가 보장되지 않는다.

**defer** — 다운로드를 네트워크에 맡기고 파싱은 계속한다. 먼저 받아졌어도 **파싱이 완전히 끝난 뒤** 실행한다. 파일이 여러 개면 다운로드는 동시에 진행되지만 **실행은 태그 작성 순서대로** 이루어진다.

### 비교

|                             | 옵션 없음 | async | defer              |
| --------------------------- | --------- | ----- | ------------------ |
| 다운로드 중 파싱이 멈추는가 | O         | X     | X                  |
| 실행 중 파싱이 멈추는가     | O         | O     | X (멈출 파싱 없음) |
| 순서가 보장되는가           | O         | X     | O                  |

```
         시간 →
[1] 옵션 없음
HTML 파싱   ---         ---     ▼ 화면 완성
다운로드         ---
실행                ---

[2] async
HTML 파싱   ------     ---      ▼ 화면 완성
다운로드     ------
실행               ---

[3] defer
HTML 파싱   ---------    ▼ 화면 완성
다운로드     ------
실행                 ---
```

### 결론

- **`defer`가 화면을 가장 빨리 보여준다.** 파싱을 한 번도 멈추지 않기 때문
- `async`는 성능이 더 좋아서 쓰는 것이 아니라, "다른 코드와 무관하니 아무 때나 실행돼도 된다"는 선언이다. 분석 스크립트(GA)가 대표적인 경우
- `defer`의 "지연"은 **다운로드를 미루는 것이 아니라 실행**을 미룬다는 뜻이다

## 회사 `_Layout.cshtml` 확인 결과 (M1-4b)

| 위치      | 내용                                                    | 옵션        |
| --------- | ------------------------------------------------------- | ----------- |
| `head`    | 인라인 — Razor 변수를 JS 전역으로 선언                  | (해당 없음) |
| `head`    | 외부 스크립트 13개 (jQuery, swiper, moment, 자사 js 등) | **없음**    |
| `head`    | 구글 애널리틱스                                         | **`async`** |
| `body` 끝 | `site-log.js`                                           | 없음        |

**관찰**

- GA에만 `async` — 다른 코드와 무관한 분석 스크립트이므로 교과서적으로 맞는 선택
- 나머지는 `head`에 옵션 없이 있어 파싱이 그때마다 멈춘다
- 순서 의존성이 있다 (jQuery → jQuery 플러그인 → 자사 js). 그래서 `async`는 쓸 수 없다. **`defer`는 순서를 지키므로 쓸 수 있을 것으로 보이는데 붙어 있지 않다**
- 인라인 스크립트가 중간중간 섞여 있다. 외부 스크립트에만 `defer`를 붙이면 인라인이 먼저 실행되어 순서가 뒤집힌다. 이것이 미적용 이유일 가능성

**곁다리**

- `asp-append-version="true"` — 파일 해시를 쿼리스트링으로 붙여 브라우저 캐시를 무효화하는 Razor 기능
- `<script type="application/ld+json">` — 실행되는 코드가 아니라 검색엔진용 데이터. `defer`/`async`와 무관

---

## 동기 / 비동기 (M1-4c)

**동기(synchronous)** — 하나의 작업이 완전히 끝나야 다음으로 넘어간다.

**비동기(asynchronous)** — 오래 걸리는 작업을 **다른 곳에 맡겨두고** 다음 줄로 넘어간다. 맡긴 일이 끝나면 그때 돌아와서 처리한다.

### "병렬"이 아니다

JS는 일꾼이 하나다. 진짜로 두 가지를 동시에 하지는 못한다.

`setTimeout`은 JS가 시간을 세는 것이 아니라 **브라우저에게 "3초 뒤에 알려줘"라고 맡기는 것**이다. `fetch`도 네트워크에 맡긴다. 맡아주는 쪽이 JS 바깥에 있어서 JS는 손이 비는 것이지, 일꾼이 둘인 것이 아니다.

### 대표적인 예

|               | 무엇을 맡기나     |
| ------------- | ----------------- |
| `setTimeout`  | 시간              |
| `fetch`       | 네트워크 요청     |
| 이벤트 리스너 | "클릭하면 알려줘" |

셋 다 **맡겨두고 넘어간다**는 같은 구조다.

### 확인 실험

```js
console.log("1");
setTimeout(() => console.log("2"), 0);
console.log("3");
```

0초인데도 결과는 `1 → 3 → 2`. **시간이 아니라 순서의 문제다.** 맡긴 일은 지금 하던 일이 모두 끝난 뒤에야 처리된다. (원리는 이벤트 루프 — M3에서 다룬다)

### M1-5에서 만날 함정

```js
let products;
fetch("...").then((res) => {
    products = res;
});
console.log(products); // undefined
```

데이터가 도착하기 **전에** 다음 줄이 실행된다. 위 `setTimeout` 실험과 같은 일이다.
`async`/`await`는 "이건 기다렸다 가자"고 표시하는 문법이다.

---

## async / await (M1-4d)

### Q1. `await` 없이 `fetch`를 호출하면 무엇이 반환되는가

**Promise**가 반환된다.

```js
console.log(fetch("https://dummyjson.com/products"));
// Promise {<pending>}
```

Promise는 **"나중에 결과를 주겠다"는 약속 증서**다. `pending`은 아직 결과가 안 나왔다는 뜻. 증서는 받았지만 물건은 아직 안 온 상태다.

### Q2. `await`는 왜 `async` 함수 안에서만 쓸 수 있는가

`await`는 진짜로 프로그램을 멈추지 않는다. 일꾼이 하나뿐이라 진짜로 멈추면 페이지 전체가 얼어붙는다.

실제로 하는 일은 **그 함수만 일시정지시키고, 나머지 프로그램은 계속 돌게 두는 것**이다. 결과가 오면 멈췄던 자리부터 그 함수를 재개한다.

문제는 **일반 함수는 중간에 멈췄다 재개할 수 없다**는 점이다. 한번 시작하면 끝까지 달린다.

> 일반 함수는 한 번 펼치면 끝까지 읽어야 하는 책이다.
> `async` 함수는 책갈피를 꽂고 덮었다가 나중에 그 자리부터 다시 읽을 수 있는 책이다.
> `await`는 책갈피를 꽂는 행위다. 책갈피가 꽂히는 책이어야 성립한다.

`async`는 두 가지를 선언한다.

|     |                                     |
| --- | ----------------------------------- |
| ①   | 이 함수는 **멈췄다 재개할 수 있다** |
| ②   | 이 함수는 **Promise를 반환한다**    |

②가 필요한 이유 — 함수가 중간에 멈추면 호출한 쪽은 결과를 당장 못 받는다. 아무것도 안 주면 기다릴 방법이 없으므로, "나중에 줄게"라는 약속 증서를 먼저 건네야 한다.

**실전 함정**: 파일 최상단은 `async` 함수 안이 아니다.

```js
const res = await fetch('...');   // ❌ 에러

async function loadProducts() {   // ✅ 감싸야 한다
  const res = await fetch('...');
  ...
}
loadProducts();                   // 호출도 잊지 말 것
```

### Q3. `.then()` 체이닝과 `async`/`await`는 동작이 같은가

대체로 같다. 가장 큰 차이는 **가독성**이고, `async`/`await` 쪽이 위에서 아래로 읽힌다.

다만 완전히 같지는 않다. 요청을 **여러 개 동시에** 보낼 때는 `.then()` 계열이 더 자연스러운 경우가 있다. `await`를 줄줄이 쓰면 동시에 보내도 되는 요청을 하나씩 줄 세우게 된다. 요청이 하나일 때는 신경 쓰지 않아도 된다.

---

## dummyjson 쿼리 파라미터 (M1-4e)

| 파라미터 | 역할                                                        |
| -------- | ----------------------------------------------------------- |
| `limit`  | 지정한 숫자의 개수만큼만 객체를 불러온다                    |
| `skip`   | 지정한 숫자만큼 순서를 건너뛰고 그다음 객체부터 불러온다    |
| `select` | 객체의 프로퍼티 중 지정한 프로퍼티만 불러온다 (쉼표로 구분) |

```
https://dummyjson.com/products?limit=5
https://dummyjson.com/products?limit=5&skip=10
https://dummyjson.com/products?limit=5&select=title,price,thumbnail
```

### limit + skip = 페이지네이션

두 파라미터는 짝으로 쓰인다.

```
1페이지:  limit=30&skip=0     → 1~30번째
2페이지:  limit=30&skip=30    → 31~60번째
3페이지:  limit=30&skip=60    → 61~90번째
```

응답에 함께 오는 `total`(전체 개수)과 조합하면 총 페이지 수를 계산할 수 있다. (M5에서 사용)

### select

필요한 필드만 받으면 응답이 가벼워진다. `FIELDS.md`에 정리한 목록을 서버에 직접 요청할 수 있다는 뜻이다.

---

## await는 Promise를 벗겨낸다 (M1-5)

```js
fetch(url); // → Promise     약속 증서
await fetch(url); // → Response    실제 물건
```

`await`를 붙이면 Promise가 아니라 **그 안에 들어있던 값**이 나온다.

> Promise는 물품 보관증이고, `await`는 보관증을 내고 물건을 받아오는 행위다. 결과는 보관증이 아니라 물건이다.

### `await`가 두 번 필요한 이유 — Promise가 두 개다

```
① fetch(url)        →  Promise  ──await──→  Response
② response.json()   →  Promise  ──await──→  { products: [...] }
```

`.json()`은 이미 벗겨진 Response에 대고 부르는 것이고, 그 `.json()`이 **새 Promise를 또 반환**한다. 본문을 다 받아 변환하는 데 시간이 걸리기 때문이다. 그래서 두 번째 `await`로 또 벗긴다.

### 단계별로 아는 것

| 시점                         | 아는 것                             |
| ---------------------------- | ----------------------------------- |
| `fetch(url)` 직후            | **아무것도 모름.** 요청만 떠난 상태 |
| `await fetch(url)` 이후      | 상태 코드·헤더 — 성공/실패를 안다   |
| `await response.json()` 이후 | 실제 데이터                         |

이 2단계 덕분에 **본문을 받기 전에 실패를 알 수 있다.** (`response.ok`, `response.status` → M1-10에서 사용)

### 처음 틀렸던 코드

```js
const response = fetch(url); // response = Promise
const data = response.json(); // ❌ TypeError: response.json is not a function
console.log(data); //    (실행되지 않음)
```

Promise에는 `.json()` 메서드가 없다. **"데이터가 덜 왔다"가 아니라 "애초에 다른 타입"**이었다. 운송장에 대고 "상자 열어줘"라고 한 셈.

---

## `.then()` vs `async`/`await` (M1-6)

같은 동작을 두 문법으로 작성해 비교했다.

```js
// async / await
const response = await fetch(url);
const data = await response.json();
console.log(data);

// .then()
fetch(url)
    .then((response) => {
        return response.json();
    })
    .then((data) => {
        console.log(data);
    });
```

### `.then()`도 Promise를 벗기는 도구다

`await`가 "벗겨서 변수에 담아줘"라면, `.then()`은 "벗겨지면 이 함수에 넣어줘"다. **`.then()` 하나가 `await` 하나에 대응**하므로, 두 번 벗기면 `.then()`도 두 개다.

`.then()` 안에서 **`return`한 값이 다음 `.then()`으로 전달**된다. Promise를 return하면 벗겨진 상태로 넘어간다. `return`을 빠뜨리면 다음 칸에 아무것도 가지 않는다.

### 차이 ① 읽는 방향

`async`/`await`는 동기 코드와 똑같이 위에서 아래로 읽힌다. `.then()`은 체인을 따라가야 한다.

### 차이 ② 변수를 쓸 수 있는 범위 — 가장 실용적인 차이

```js
// await — 둘 다 같은 스코프에 있다
const response = await fetch(url);
const data = await response.json();
// response, data 모두 접근 가능

// .then() — 콜백 안에 갇힌다
fetch(url)
    .then((response) => {
        return response.json();
    })
    .then((data) => {
        // response는 여기서 접근 불가
    });
```

콜백의 매개변수는 그 함수 안에서만 산다. (`map`의 `product`를 바깥에서 쓰지 못했던 것과 같은 이유)

**M1-10 에러 처리에서 문제가 된다.** `response.ok`를 확인하면서 `data`도 써야 하는데, `.then()` 방식에서는 두 값이 서로 다른 함수에 흩어져 있다.

### 차이 ③ 에러 처리

|                 |                                    |
| --------------- | ---------------------------------- |
| `async`/`await` | `try` / `catch` — 일반 코드와 동일 |
| `.then()`       | 체인 끝에 `.catch()`               |

### 결론

실무 기본은 `async`/`await`. `.then()`은 **읽을 줄만 알면 된다** — 오래된 코드나 라이브러리 예제에서 자주 만난다.

### 줄여 쓰기

화살표 함수는 중괄호 없이 쓰면 그 값을 자동으로 return한다.

```js
(x) => {
    return x * 2;
}; // 길게
(x) => x * 2; // 같은 뜻

fetch(url)
    .then((response) => response.json())
    .then((data) => console.log(data));
```

---

## 멘토 메모 — Promise.all / Array.prototype (2026-10-22)

리뷰 때 멘토가 `main.js`에 남겨준 두 개의 스케치. 각각 다른 주제이며, **빠르게 적은 메모라 그대로는 동작하지 않는다.** 고쳐서 돌려보는 것 자체가 "코드를 읽고 분석하는" 연습이 된다.

### ① `Promise.all` — 여러 요청을 동시에

**문제 상황** — 서로 상관없는 요청인데 줄을 세우게 된다.

```js
const a = await fetch(url1); // 1초
const b = await fetch(url2); // 또 1초
const c = await fetch(url3); // 또 1초
// 총 3초
```

**해결**

```js
const results = await Promise.all([fetch(url1), fetch(url2), fetch(url3)]);
// 총 1초
```

세 개를 동시에 출발시키고 전부 도착할 때까지 기다린다.

> 심부름 세 개를 한 사람에게 순서대로 시키는 것과, 세 명에게 동시에 보내는 것의 차이.

- 결과는 **배열로, 보낸 순서 그대로** 돌아온다 (도착 순서가 아님)
- **하나라도 실패하면 전체가 실패**한다

**원본 메모와 다른 점**

```js
Promise.all(fn1, fn2, fn3); // ❌ 인자 3개
Promise.all([fn1(), fn2(), fn3()]); // ✅ 배열 하나 + 함수를 호출
```

`Promise.all`은 **배열 하나**를 받는다. 그리고 함수 자체가 아니라 **호출 결과(Promise)**를 넣어야 한다. `fn1`은 함수고, `fn1()`이 Promise다.

### ② `Array.prototype` — map은 어디서 오는가

**프로토타입은 모든 배열이 함께 쓰는 공용 도구 상자다.**

```js
[1,2,3].map(...)
["a","b"].map(...)
```

배열마다 `map` 복사본을 들고 있는 것이 아니다. `Array.prototype`이라는 상자에 `map`이 하나 있고, 모든 배열이 거기서 꺼내 쓴다. `map`, `filter`, `join`, `find` 전부 여기 들어있다.

> 아파트 공용 창고. 집집마다 사다리를 사두는 대신 창고에 하나 두고 꺼내 쓴다.

거기에 내 도구를 추가할 수도 있다. 멘토 메모가 그것이다.

**원본 메모와 다른 점**

```js
// 원본 — list가 undefined가 된다
Array.prototype.first = function (list) {
    return { ...list[0] };
};
sampleProducts.first(); // 인자 없이 호출

// 수정 — this가 호출한 배열을 가리킨다
Array.prototype.first = function () {
    return { ...this[0] };
};
```

메서드 안에서 **"나를 호출한 그 배열"**을 가리키는 것은 `this`다.

**진짜 포인트는 `{ ...list[0] }`**

```js
return list[0]; // 원본 객체를 그대로 돌려줌 → 받은 쪽에서 고치면 원본도 바뀜
return { ...list[0] }; // 내용을 복사한 새 객체 → 고쳐도 원본이 안전
```

멘토가 "map 안의 객체는 새로운 것이 아니다"라고 한 바로 그 지점. (→ 태스크 1-12b)

단, 스프레드도 **한 겹만** 복사한다. 객체 안에 또 객체가 있으면 그것은 여전히 공유된다. 그래서 **얕은 복사**라고 부른다.

**실무 참고** — `Array.prototype`에 메서드를 추가하는 것은 개념 설명용이고 실제 프로젝트에서는 피한다. 다른 라이브러리가 같은 이름을 쓰면 충돌하기 때문이다.

### 이어지는 곳

| 메모              | 연결                                |
| ----------------- | ----------------------------------- |
| `Promise.all`     | M1-6에서 짚은 "여러 요청 동시 처리" |
| `Array.prototype` | M1-12 "배열 메서드와 참조/값"       |

---

# M1-7 ~ M1-12a 정리 (2026-10-27)

## M1-7 — API 데이터로 전체 렌더링

### 구조

| 함수                | 받는 것       | 돌려주는 것                    |
| ------------------- | ------------- | ------------------------------ |
| `createProductCard` | 상품 객체 1개 | HTML 문자열                    |
| `loadProducts`      | 없음          | 상품 배열 (Promise에 싸여서)   |
| `render`            | 없음          | 없음 — 화면을 바꾸는 것이 목적 |

### 헷갈렸던 것 ① — `return data`가 맞나?

맞다. 다만 **`async` 함수의 반환값은 Promise에 싸여서 나온다.**

```js
const result = loadProducts(); // Promise {<pending>}
const result = await loadProducts(); // 실제 배열
```

`fetch`가 Promise를 돌려줬던 것과 같다. **`async` 함수는 전부 그렇다.** 그래서 받는 쪽에서 또 `await`로 벗겨야 하고, 그러려면 받는 쪽도 `async` 함수여야 한다. 비동기가 전염되는 이유다.

### 헷갈렸던 것 ② — `render`는 받는 것도 돌려주는 것도 없다?

"받다/돌려주다"에 두 가지 뜻이 섞여 있었다.

|               | 뜻                                   | 확인 방법             |
| ------------- | ------------------------------------ | --------------------- |
| 문법적 입출력 | 괄호로 받고 `return`으로 내보내는 것 | 코드에 적혀 있음      |
| 하는 일(효과) | 함수가 일으키는 변화                 | 함수 몸통을 읽어야 앎 |

`render()`는 괄호가 비어 있고 `return`이 없다. `products`는 밖에서 받은 것이 아니라 **직접 가서 가져온 것**이고, 만든 `<li>`들은 `return`으로 나가는 것이 아니라 **DOM에 직접 꽂힌다.**

```js
const result = await render();
console.log(result); // undefined
```

그래서 `createProductCard`는 어디서든 쓸 수 있지만, `render`는 `.product-list`가 있는 페이지에서만 동작한다. **바깥을 안 건드리는 함수가 재사용하기 쉽다.**

---

## M1-8 — 로딩 표시

### 핵심 — `await` 앞에 넣어야 한다

```js
async function render() {
    productList.innerHTML = `<li>불러오는 중...</li>`;   // ← await 앞
    const products = await loadProducts();
    productList.innerHTML = products.map(...).join("");
}
```

`await` 뒤에 쓰면 **이미 데이터가 도착한 뒤**라 로딩 표시가 보일 틈이 없다.

### 지울 필요가 없다

`innerHTML`에 새 값을 넣으면 안에 있던 것이 **통째로 교체**된다. 로딩 표시를 따로 찾아 제거하는 코드가 필요 없다.

> 화이트보드를 지우고 새로 쓰는 것이 아니라, 보드를 통째로 바꾸는 셈.

### 확인 방법

개발자도구 Network 탭 → **No throttling → Slow 4G**. 인터넷이 빠르면 로딩 표시를 볼 틈이 없다.

---

## M1-9 — 에러 상황 관찰

URL을 `products` → `productss`로 바꿔 404를 유발했을 때 나온 것.

```
GET .../productss 404 (Not Found)
Uncaught (in promise) SyntaxError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON
```

### 핵심 — `fetch`는 404를 에러로 보지 않는다

```js
const response = await fetch(".../productss"); // ✅ 정상 통과
```

**"요청을 보내고 답을 받는 데 성공했다"**는 관점이다. 답의 내용이 404일 뿐이다.

> 편지를 보냈는데 "수취인 불명"이라는 **회신을 받은** 것. 편지가 안 간 것이 아니다.

많은 사람이 "404면 catch로 빠지겠지" 하고 짰다가 당하는 함정.

### `"<!DOCTYPE"... is not valid JSON`의 의미

진짜 에러는 `.json()`에서 났다. 서버가 404 **안내 HTML 페이지**를 돌려줬고, `.json()`이 그것을 JSON으로 파싱하려다 첫 글자 `<`에서 터진 것.

**이 메시지가 보이면 "API가 JSON 대신 HTML을 돌려줬다"는 신호다.** URL이 틀렸거나, 로그인 페이지로 튕겼거나, 서버 에러 페이지인 경우가 대부분.

### 헷갈렸던 것 — "render까지 가지도 못한 것 아닌가?"

아니다. **`render`는 이미 진행 중이었고, 에러가 `render`로 올라온 것이다.**

```
render()                          ← 실행 시작
  ├─ innerHTML = "로딩"            ✅ 실행됨 (화면에 보였다 = 증거)
  └─ await loadProducts()         ← 여기서 멈춰 기다림
       ├─ await fetch(...)        ✅ 성공 (404 응답을 받음)
       └─ await response.json()   ❌ 여기서 에러
```

**에러는 부른 쪽으로 거슬러 올라간다.**

```
response.json() 에러
  → loadProducts 중단, 위로 넘김 (try/catch 없음)
    → render 중단, 위로 넘김 (try/catch 없음)
      → 최상단: 아무도 안 잡음 → "Uncaught (in promise)"
```

> 직원이 처리 못 하면 위로 보고한다. 끝까지 아무도 못 처리하면 "미처리"로 기록된다.

그리고 "스크립트가 멈춘다"는 것도 정확히는 **그 함수 체인만** 멈춘다. `render();` 아래에 다른 코드가 있었다면 멀쩡히 실행됐을 것이다.

---

## M1-10 — 에러 처리

### 구조

```js
async function loadProducts() {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`상품 목록 요청 실패 (${response.status})`);
    }
    const data = await response.json();
    return data.products;
}

async function render() {
    productList.innerHTML = `<li class="product-list__loading">불러오는 중...</li>`;
    try {
        const products = await loadProducts();
        productList.innerHTML = products.map((product) => createProductCard(product)).join("");
    } catch (error) {
        console.error(error);
        productList.innerHTML = `<li class="product-list__error">상품 리스트를 불러올 수 없습니다.</li>`;
    }
}
```

### `response.ok`

**메서드가 아니라 속성**이다. 괄호로 구분한다.

```js
response.json(); // 괄호 있음 → 메서드. 동작
response.ok; // 괄호 없음 → 속성. 값
```

상태 코드가 **200~299면 `true`**, 그 외는 `false`. 정확한 코드는 `response.status`로 본다. **분기는 `ok`로, 로그에는 `status`로.**

그리고 이것은 JS 언어가 아니라 **브라우저가 제공하는 것**이다.

| 어디서 왔나          | 예                                                 |
| -------------------- | -------------------------------------------------- |
| JavaScript 언어 자체 | `map`, `filter`, `length`, `Promise`               |
| 브라우저가 제공      | `document`, `fetch`, `Response.ok`, `localStorage` |

Node.js(서버)에는 `document`가 없다. "분명 되는 코드인데 여기선 안 되네?" 할 때 이 구분을 떠올릴 것.

### `throw` — 에러를 직접 던지기

지금까지의 에러는 JS가 만든 것이었다(`TypeError`, `SyntaxError`). `throw`는 **내가 만들어 던지는 것**이다.

> 지금까지는 기계가 고장 나서 멈춘 것. `throw`는 내가 비상정지 버튼을 누르는 것.

실행되면 세 가지가 일어난다.

1. 그 자리에서 **함수가 즉시 중단**된다
2. **아래 코드는 실행되지 않는다** — `.json()`이 안 불리니 "파싱 실패"가 생길 틈이 없다
3. **에러가 부른 쪽으로 올라간다** → `render`의 `catch`가 잡는다

`new Error(...)`로 감싸는 이유는 **`.message`와 `.stack`(발생 위치)이 따라오기 때문**이다. 문자열만 던지면 위치 정보가 사라진다.

**`return null`이 아니라 `throw`를 쓰는 이유** — `null`은 부른 쪽에서 매번 확인해야 하고 깜빡하면 한참 뒤 엉뚱한 자리에서 터진다. `throw`는 무시할 수 없다. **에러는 눈에 띄게 만드는 것이 안전하다.**

### 왜 `loadProducts`에서 확인하나

① "데이터를 제대로 가져왔는가"는 가져오는 쪽의 책임이다.

② **`render`의 `catch`에서는 이미 늦다.** `.json()`이 `loadProducts` 안에 있으므로, 거기서 막지 않으면 에러가 "JSON 파싱 실패"로 변질된 뒤에 올라온다.

### `console.error`를 쓸 것

```js
console.log(error); // 흰 글씨
console.error(error); // 빨간 글씨 + 스택 추적 + Errors 필터에 잡힘
```

그리고 `catch (error)`로 받아놓고 안 쓰면 **에러가 조용히 사라진다.** 사용자에겐 친절한 메시지, 개발자에겐 실제 에러 — 둘 다 필요하다.

### 에러 메시지는 "나중에 로그를 볼 자신"을 위해 쓴다

```
404 에러가 발생하였습니다.      ← 무슨 요청이 실패했는지 모름
상품 목록 요청 실패 (404)       ← 어디서 났는지 바로 보임
```

### 작업 습관

테스트용으로 바꿔둔 URL, `console.log`, 주석 처리한 코드가 그대로 커밋되는 사고가 흔하다. **커밋 전 `git diff`로 한 번 훑을 것.**

---

## M1-12a — 원시 타입과 참조 타입

### 변수에 무엇이 담기는가

|                                                        | 변수에 담기는 것        |
| ------------------------------------------------------ | ----------------------- |
| **원시 타입** (숫자, 문자열, boolean, null, undefined) | **값 자체**             |
| **참조 타입** (객체, 배열, 함수)                       | **값이 있는 곳의 주소** |

> 원시 타입은 쪽지에 숫자를 적어두는 것. 복사하면 쪽지가 두 장 생기고 서로 무관하다.
> 참조 타입은 쪽지에 **집 주소**를 적어두는 것. 복사하면 쪽지는 두 장이지만 **가리키는 집은 하나**다.

### 실험 결과

```js
let a = 1;
let b = a;
b = 2;
console.log(a); // 1    ← 값을 복사했으므로 별개

let obj1 = { n: 1 };
let obj2 = obj1;
obj2.n = 2;
console.log(obj1.n); // 2    ← 같은 집을 고쳤다

const arr1 = [1, 2, 3];
const arr2 = arr1;
arr2.push(4);
console.log(arr1); // [1,2,3,4]  ← 같은 배열

const arr = [1, 2, 3];
arr.push(4);
console.log(arr); // [1,2,3,4]  ← const여도 내용은 바꿀 수 있다
```

### 헷갈렸던 것 — 등호 왼쪽에 점이 있는가

```js
obj4.n = 2; // 왼쪽에 점(.)  → 집 안의 가구를 바꾼다      → 원본도 바뀜
obj4 = { n: 2 }; // 왼쪽이 변수   → 쪽지를 새 주소로 바꿔 쓴다  → 원본은 그대로
```

```
처음:              obj3 ──┐
                          ├──→ [집A: {n:1}]
                   obj4 ──┘

obj4.n = 2:        obj3 ──┐
                          ├──→ [집A: {n:2}]   ← 둘 다 영향받음
                   obj4 ──┘

obj4 = {n:2}:      obj3 ─────→ [집A: {n:1}]   ← 그대로
                   obj4 ─────→ [집B: {n:2}]   ← 새 집으로 이사
```

**쪽지는 처음부터 두 장이었다.** 공유된 것은 변수가 아니라 **가리키는 대상**이다. 그래서 "독립했다"보다 **"가리키는 대상이 바뀌었다"**가 정확한 표현이다.

### `const`가 막는 것

```js
const arr = [1, 2, 3];
arr = [4, 5, 6]; // ❌ 왼쪽이 변수 자체 → const가 막음
arr.push(4); // ✅ 변수를 안 건드림
arr[0] = 99; // ✅ 집 안을 바꾸는 것
```

**`const`는 "쪽지를 다시 쓰지 마라"는 뜻이다.** 집 안을 어떻게 고치든 상관하지 않는다.

### 두 질문을 분리할 것

|     | 질문                          | 답                       |
| --- | ----------------------------- | ------------------------ |
| A   | 재할당이 **가능한가?**        | `let`이면 O, `const`면 X |
| B   | 재할당하면 **원본도 바뀌나?** | 아니오. 내 쪽지만 바뀐다 |

`const`는 A만 통제한다. B는 `let`이든 `const`든 항상 같다.

### 진짜로 복사하려면 — 새 집을 짓는다

```js
const obj2 = { ...obj1 }; // 내용을 옮겨 담은 새 객체
const arr2 = [...arr1]; // 새 배열
```

멘토 메모의 `{ ...list[0] }`가 이것이다. 다만 **한 겹만** 새로 짓는다(얕은 복사). → M1-12b

### 왜 지금 이것을 하는가

M4에서 이런 버그가 난다.

```js
const item = products.find((p) => p.id === 1); // 주소를 받음
item.quantity = 3; // 장바구니 수량 변경
// → 상품 목록의 원본 상품도 quantity가 3이 된다
```

에러도 안 나고 조용히 일어난다. M2에서 `find`를 쓰기 시작하므로 그전에 짚고 간다.

---

## 이번 구간에서 반복된 교훈

- **에러 메시지를 끝까지 읽을 것.** `is not valid JSON`, `is not a function` 모두 원인을 직접 가리키고 있었다
- **"왜 이렇게 됐지?"로 접근할 것.** 쉼표를 지우려다 배열→문자열 변환을 알게 됐고, 404를 쫓다가 `fetch`의 2단계 구조를 알게 됐다
- **주석은 코드 바로 위에, "왜"를 적을 것.** 주석이 코드에서 떨어지면 금방 거짓말이 된다
- **커밋 전에 `git diff`**

---

## M1-12b — map의 얕은 복사

### 두 가지를 구분할 것

```js
sampleProducts.map((i) => {
    console.log(i);
});
//                   ↑           ↑
//          콜백이 받는 것    여기서 찍히는 것 = 요소 하나(객체)
```

`console.log(i)`는 **배열 안을 들여다본 것**이다. `map` 자체가 무엇을 돌려주는지는 결과를 받아서 찍어야 보인다.

```js
const result = sampleProducts.map((i) => {
    console.log(i);
});
console.log(result); // [undefined, undefined, undefined]  ← 배열이다
```

콜백이 아무것도 `return` 안 했으니 안은 `undefined`지만 **상자 자체는 배열**이고, **요소 3개가 들어가 3개가 나왔다.**

> 컨베이어 벨트에 물건 3개를 올리면 가공이 되든 안 되든 끝에서 3개가 나온다. 아무것도 안 내보내면 빈 칸 3개가 나온다.

M1-7에서 화면이 비었던 이유가 이것이었다. (`return` 누락 → `[undefined, ...]` → `join("")` → `""`)

|                     | 무엇인가                         |
| ------------------- | -------------------------------- |
| 콜백의 매개변수     | 배열의 **요소 하나**             |
| `map(...)`의 반환값 | **새 배열** (요소 개수는 그대로) |

### 새 배열이지만 안의 객체는 새것이 아니다

```js
const copied = sampleProducts.map((p) => p);

console.log(sampleProducts === copied); // false  ← 배열은 새것
console.log(sampleProducts[0] === copied[0]); // true   ← 객체는 같은 것
```

```
원본 배열 = 집 주소 3개가 적힌 장부 A

map(p => p) 실행
  → 새 장부 B를 만들고
  → A에 적힌 주소들을 그대로 베껴 적는다

장부 A  [ 주소1 | 주소2 | 주소3 ]
장부 B  [ 주소1 | 주소2 | 주소3 ]   ← 장부는 다른 책, 적힌 주소는 같음
           ↓
        같은 집
```

### 헷갈렸던 것 — `===`는 무엇을 비교하는가

**쪽지(변수)가 몇 장인지가 아니라, 쪽지에 적힌 주소를 비교한다.**

```js
const a = [1, 2, 3];
const b = a;
console.log(a === b); // true   ← 쪽지는 두 장이지만 적힌 주소가 같다
```

변수를 두 개 쓰면 쪽지는 **항상** 두 장이다. 그러므로 "쪽지가 두 장이라서 `false`"는 성립하지 않는다.

`map`에서 `false`가 나오는 이유는 **`map`이 새 배열(새 집)을 지어서 두 쪽지에 다른 주소가 적혔기** 때문이다.

```
const copied = sampleProducts
  쪽지A [주소1] ──┐
  쪽지B [주소1] ──┴──→ [배열]        === true

const copied = sampleProducts.map(p => p)
  쪽지A [주소1] ──→ [배열 원본]
  쪽지B [주소2] ──→ [배열 새것]       === false
```

### 그래서 생기는 일

```js
copied[0].price = 0;
console.log(sampleProducts[0].price); // 0   ← 원본도 바뀐다
```

**멘토 메모 "map 안의 객체는 새로운 것이 아니다"가 이 말이었다.**

### 칸 안을 바꾸는 것과 칸을 바꾸는 것

```js
copied[0].price = 0; // ① 주소가 가리키는 집 안을 바꿈  → 원본도 바뀜
copied[1] = { title: "..." }; // ② 장부 칸에 다른 주소를 적음     → 원본은 그대로
```

M1-12a의 구분이 배열 칸에 적용된 것이다. 등호 왼쪽에 **속성 접근이 있으면 ①**, **칸 자체에 대입하면 ②**.

```js
obj4.n = 2; // 집 안을 바꿈    → 원본도 바뀜
obj4 = { n: 2 }; // 쪽지를 바꿔 씀  → 원본은 그대로
```

방향은 상관없다. 원본을 바꾸든 `copied`를 바꾸든 같은 집을 보고 있으므로 양쪽에서 다 보인다.

### 정리

> `map`은 새 배열을 만든다. 하지만 그 배열에 담기는 것은 **원본과 같은 객체의 주소**다.
> 그래서 어느 쪽에서든 **그 객체의 속성을 바꾸면** 양쪽 모두에서 바뀐 값이 보인다.
> 단, 배열의 칸에 **다른 객체를 넣는 것**은 그 배열에만 영향을 준다.

### 진짜로 복사하려면 — map 안에서 새 객체를 만든다

```js
const copied = sampleProducts.map((p) => ({ ...p }));

console.log(sampleProducts[0] === copied[0]); // false  ← 새 집
copied[0].price = 0;
console.log(sampleProducts[0].price); // 9.99   ← 원본 안전
```

**괄호를 빠뜨리면 안 된다.**

```js
(p) => { ...p }      // ❌ 중괄호를 '함수 몸통'으로 해석 → 문법 에러
(p) => ({ ...p })    // ✅ 괄호로 감싸야 '객체'로 해석
```

화살표 함수에서 객체를 바로 돌려줄 때만 생기는 함정이다. 중괄호가 "함수 몸통"과 "객체" 두 가지 뜻을 모두 갖기 때문.

### 얕은 복사의 한계

```js
console.log(sampleProducts[0].reviews === copied[0].reviews); // true ← 여전히 공유
```

`{ ...p }`는 p의 속성들을 새 객체에 **옮겨 담을 뿐**이다. `reviews`는 배열(참조 타입)이라 **주소가 옮겨 담긴다.**

> 집은 새로 지었는데 그 안의 금고 주소는 그대로 베껴 적은 셈.

이것이 **얕은 복사**라 부르는 이유다. 한 겹만 새로 만들고 그 안쪽은 여전히 공유된다. 지금 과제에서는 `reviews`를 직접 수정할 일이 없어 문제가 되지 않지만, **"스프레드를 썼으니 완전히 안전하다"고 믿으면 안 된다.**

---

## M1-12c — filter / find / reduce

### 실험 설계 주의

처음에 이렇게 확인했더니 진짜 모습이 안 드러났다.

```js
sampleProducts.filter((p) => p); // 전부 통과 → 개수 그대로
sampleProducts.reduce((p) => p); // 누적값을 그대로 반환 → 첫 요소
```

**콜백이 아무 일도 하지 않으면 메서드의 성격이 드러나지 않는다.** `filter`는 조건을 줘야 하고, `reduce`는 두 번째 매개변수까지 써야 한다.

- `p`가 객체이므로 JS에서 항상 "참"으로 취급 → `filter`가 전부 통과시킴
- `reduce` 콜백은 `(누적값, 현재요소)` 두 개를 받는데 하나만 썼음

### filter

콜백이 **`true`/`false`를 돌려주길** 기대한다. "이걸 남길까요?"를 묻는 것.

```js
sampleProducts.filter((p) => p.price > 15); // 조건에 맞는 것만
```

**항상 배열을 돌려준다.** 0개여도 `[]`, 1개여도 `[{...}]`.

```js
Array.isArray(sampleProducts.filter((p) => p.price > 100)); // true
```

### 헷갈렸던 것 — filter와 find

처음에 "filter는 배열이 될 수도 객체가 될 수도 있다"고 생각했는데, 그건 `find`다.

```js
products.filter((p) => p.id === 1); // [{...}]  ← 배열 (1개짜리)
products.find((p) => p.id === 1); // {...}    ← 객체 그 자체
```

|          | 돌려주는 것                    | 못 찾으면    |
| -------- | ------------------------------ | ------------ |
| `filter` | **배열** (조건에 맞는 전부)    | `[]` 빈 배열 |
| `find`   | **요소 자체** (처음 찾은 하나) | `undefined`  |

> `filter`는 체로 거르는 것 — 남은 것들을 그릇에 담아 준다.
> `find`는 찾아서 집어 오는 것 — 손에 하나를 쥐여 준다.

**M2에서 바로 쓰인다.** "장바구니에 이 상품이 이미 있나?"를 확인할 때 `find`를 쓴다. 찾았으면 그 객체의 수량을 올려야 하므로 객체 자체가 필요하다.

### reduce

콜백이 두 개를 받는다.

```js
(누적값, 현재요소) => 새_누적값;
```

```js
sampleProducts.reduce((acc, cur) => acc + cur.price, 0);
//                                                   ↑ 시작값
```

동작 과정

```
시작값 0
1회차:  acc=0      cur=상품1(9.99)   → 0 + 9.99 = 9.99
2회차:  acc=9.99   cur=상품2(19.99)  → 9.99 + 19.99 = 29.98
3회차:  acc=29.98  cur=상품3(29.99)  → 29.98 + 29.99 = 59.97
결과: 59.97
```

**이전 회차의 결과가 다음 회차의 `acc`로 들어간다.** 눈덩이를 굴리는 것.

### reduce가 돌려주는 타입은 내가 정한다

```js
reduce((acc, cur) => acc + cur.price, 0); // 59.97                 (숫자)
reduce((acc, cur) => acc + cur.brand, ""); // "EssenceGlamour..."   (문자열)
```

시작값을 `[]`나 `{}`로 주면 배열이나 객체도 만들 수 있다. `map`과 `filter`가 하는 일을 `reduce`로 전부 흉내 낼 수 있다. **그래서 가장 강력하고 가장 어렵다.**

### 정리

|          | 콜백이 돌려줘야 할 것 | 메서드가 돌려주는 것 | 개수                  |
| -------- | --------------------- | -------------------- | --------------------- |
| `map`    | 변환된 값             | **새 배열**          | 그대로 (n → n)        |
| `filter` | `true` / `false`      | **새 배열**          | 줄어듦 (n → 0~n)      |
| `find`   | `true` / `false`      | **요소 자체**        | 하나 또는 `undefined` |
| `reduce` | 새 누적값             | **내가 정한 것**     | 하나                  |

> `map`은 컨베이어 벨트 — 3개 넣으면 3개 나온다
> `filter`는 체 — 3개 넣으면 0~3개가 남는다
> `find`는 집게 — 하나를 집어 온다
> `reduce`는 믹서 — 전부 갈아서 하나로 만든다

### 공통점

`map` `filter` `find` `reduce` `join` 모두 **원본을 바꾸지 않는다.** 새것을 만들어 돌려준다.

반면 `push`는 원본을 직접 고친다 (M1-12a 실험 ③에서 `arr2.push(4)`가 `arr1`도 바꿨다). → M1-12d에서 정리

---

## M1-12d — 원본을 바꾸는 메서드 구분

### 확인 방법

메서드를 실행한 뒤 **원본만** 찍어본다. 반환값은 받지 않는다.

```js
const fresh = () => [3, 1, 2]; // 매번 새 배열을 만드는 함수

let a;
a = fresh();
a.push(4);
console.log("push   ", a);
a = fresh();
a.pop();
console.log("pop    ", a);
a = fresh();
a.sort();
console.log("sort   ", a);
a = fresh();
a.reverse();
console.log("reverse", a);
a = fresh();
a.splice(1, 1);
console.log("splice ", a);
a = fresh();
a.slice(0, 2);
console.log("slice  ", a);
a = fresh();
a.concat(4);
console.log("concat ", a);
```

### 결과

| 메서드        | 원본                 | 반환값                |
| ------------- | -------------------- | --------------------- |
| `push(4)`     | `[3,1,2,4]` **변함** | `4` (새 길이)         |
| `pop()`       | `[3,1]` **변함**     | `2` (꺼낸 요소)       |
| `sort()`      | `[1,2,3]` **변함**   | `[1,2,3]` (원본 자체) |
| `reverse()`   | `[2,1,3]` **변함**   | `[2,1,3]` (원본 자체) |
| `splice(1,1)` | `[3,2]` **변함**     | `[1]` (제거된 요소들) |
| `slice(0,2)`  | `[3,1,2]` 그대로     | `[3,1]` (새 배열)     |
| `concat(4)`   | `[3,1,2]` 그대로     | `[3,1,2,4]` (새 배열) |

**변경 메서드**: `push` `pop` `sort` `reverse` `splice`
**비변경 메서드**: `slice` `concat` — 그리고 `map` `filter` `find` `reduce` `join`

### 반환값이 더 중요하다

**변경 메서드는 "결과 배열"을 돌려주지 않는다.** 원본을 직접 고치는 것이 일이므로 반환값은 부가 정보다.

```js
const result = arr.push(4); // result = 4  (배열이 아님!)
```

"push한 결과를 변수에 담아야지" 하고 쓰면 숫자가 들어온다.

### sort의 함정

```js
b.sort() === b; // true
```

**`sort`가 돌려주는 것은 새 배열이 아니라 원본 그 자체다.** 같은 주소를 다시 건네줄 뿐이다.

```js
const sorted = products.sort((a, b) => a.price - b.price);
// sorted와 products는 같은 배열. products의 순서도 영구히 바뀐다
```

M5에서 정렬을 넣을 때 이것을 모르면 **"필터를 바꿨더니 원래 순서로 안 돌아온다"**는 버그를 만난다.

**피하는 법** — 복사본을 정렬한다.

```js
const sorted = [...products].sort((a, b) => a.price - b.price);
```

### slice와 splice — 한 글자 차이, 정반대 성격

|            | 영어 뜻                | 하는 일                        |
| ---------- | ---------------------- | ------------------------------ |
| **slice**  | 얇게 **썰어 가져오다** | 원본은 두고 잘라낸 사본을 준다 |
| **splice** | 잘라 **이어 붙이다**   | 원본을 직접 수술한다           |

> `slice`는 빵을 썰어 한 조각 가져오는 것, `splice`는 필름을 잘라내고 다시 이어 붙이는 것. 후자는 원본 필름이 바뀐다.

가장 많이 헷갈리는 짝이다.

### 원본을 바꾸지 않는 최신 버전

```js
arr.toSorted(); // 정렬된 새 배열 (원본 그대로)
arr.toReversed(); // 뒤집힌 새 배열
arr.toSpliced(); // splice 결과를 새 배열로
arr.with(0, 99); // 0번째만 바꾼 새 배열
```

**`to`로 시작하면 원본을 바꾸지 않는 버전**이다. 비교적 최근에 추가되었고 현재 브라우저에서 동작한다.

`[...products].sort(...)`로도 같은 효과를 낼 수 있다.

### 왜 이 구분이 중요한가

원본을 바꾸는 메서드를 모르고 쓰면 **에러 없이 조용히** 다른 곳이 망가진다. M4에서 장바구니를 다루고 M5에서 필터·정렬을 다룰 때 바로 나타난다.

**기본 전략: 가능하면 원본을 바꾸지 않는 쪽을 쓴다.** 꼭 바꿔야 할 때만 변경 메서드를 쓰고, 그때는 "지금 원본을 바꾸고 있다"를 의식한다.

---

# M2-1 ~ M2-3 정리 (2026-11-04)

## M2-1 — 헤더 장바구니 아이콘과 뱃지

`index.html` 헤더에 버튼을 추가하고, 숫자를 담을 `<span>`을 안에 두었다.

```html
<button class="cart-button" type="button" aria-label="장바구니">
    <svg class="cart-button__icon" ...></svg>
    <span class="cart-button__count">0</span>
</button>
```

- 숫자는 지금 `0`으로 고정이다. M2-5에서 JS가 이 값을 바꾼다.
- 아이콘 `<svg>`에 `aria-hidden="true"`를 주고 버튼에 `aria-label`을 둔다. 아이콘은 읽어줄 내용이 없고, 버튼의 이름은 따로 알려줘야 하기 때문이다.
- 뱃지는 `position: absolute`로 아이콘 위에 겹친다. 부모인 `.cart-button`에 `position: relative`가 있어야 기준이 잡힌다.

## M2-2 — 상품 카드에 담기 버튼

`createProductCard`의 템플릿 리터럴 안에 버튼을 추가했다.

```html
<button class="product-card__add" type="button" data-id="${product.id}">담기</button>
```

`<li>`에도 `data-id`가 있지만 버튼에도 넣었다. **클릭된 요소에서 바로 id를 꺼내기 위해서**다.

---

## M2-3 — 이벤트 위임

### 버튼마다 리스너를 달면 안 되는 이유

```js
// 이 방식은 이 프로젝트에서 동작하지 않는다
document.querySelectorAll(".product-card__add").forEach((button) => {
    button.addEventListener("click", ...);
});
```

**① 등록 시점에 버튼이 아직 없다.**
버튼은 `fetch`가 끝나고 `innerHTML`에 꽂힌 뒤에야 생긴다. 그 전에 `querySelectorAll`을 돌리면 결과가 0개다.

**② `innerHTML`을 다시 쓰면 리스너가 사라진다.**
목록을 다시 그리는 순간 기존 버튼은 통째로 버려진다. 거기 달아둔 리스너도 함께 사라진다. M5에서 필터·정렬을 넣으면 바로 겪게 된다.

### 해결 — 부모에 하나만 단다

```js
productList.addEventListener("click", (event) => {
    const clicked = event.target;

    if (clicked.classList.contains("product-card__add")) {
        const productId = Number(clicked.dataset.id);
        console.log(productId);
    }
});
```

`.product-list`는 `index.html`에 처음부터 있고 `innerHTML`로 바뀌는 건 그 **안쪽**이라, 리스너가 계속 살아 있다.

> 아파트 경비실. 집집마다 우편함을 관리하는 대신 1층 경비실 하나를 두고 "몇 호 거지?"를 판단해 전달한다. 세대가 이사를 들고 나도 경비실은 그대로다.

### `event.target`은 "실제로 눌린 가장 안쪽 요소"다

리스너는 `<ul>`에 달았지만 `event.target`은 `<ul>`이 아니다.

| 클릭한 곳   | `event.target`                       |
| ----------- | ------------------------------------ |
| 상품 이미지 | `<img class="product-card__image">`  |
| 상품명      | `<h3 class="product-card__name">`    |
| 담기 버튼   | `<button class="product-card__add">` |

그래서 **"담기 버튼이 맞는지" 걸러내는 과정이 반드시 필요하다.** 필터가 없으면 이미지를 눌러도 담기가 실행된다.

### 이번에 쓴 DOM API

| 문법                                     | 하는 일                               |
| ---------------------------------------- | ------------------------------------- |
| `event.target`                           | 실제로 클릭된 요소                    |
| `element.classList.contains("클래스명")` | 그 클래스를 가졌는지 `true` / `false` |
| `element.dataset.id`                     | `data-id` 속성값을 꺼낸다             |

---

## `dataset`으로 꺼낸 값은 항상 문자열이다

### 확인

```js
console.log(productId, typeof productId); // "5" string
```

### 이유

**HTML 속성값은 예외 없이 문자열이다.** HTML에는 숫자 타입이라는 개념 자체가 없다. `data-id="5"`의 `5`는 숫자가 아니라 글자다.

`dataset`은 속성을 **있는 그대로 읽어오는 통로**라 타입을 바꾸지 않는다. `getAttribute()`, `input.value`도 같은 이유로 항상 문자열이다.

### 그냥 두면 어디서 터지나

```js
const product = products.find((p) => p.id === productId);
//                                   숫자      문자열
//                                    5   ===   "5"   →  false
```

**영원히 `undefined`가 나온다. 그런데 에러는 나지 않는다.** `find`는 못 찾으면 조용히 `undefined`를 돌려주기 때문이다.

M1-12에서 정리한 두 가지가 여기서 만난다.

- `find`는 못 찾으면 `undefined` (에러 아님)
- `===`는 값뿐 아니라 **타입까지** 같아야 `true`

### 대응

```js
const productId = Number(clicked.dataset.id);
```

**꺼내는 그 자리에서 바로 숫자로 바꾼다.** 그 아래로는 전부 숫자이므로 더 신경 쓸 일이 없다.

> **타입 변환은 경계에서 한 번만.** 바깥에서 들어온 값(HTML 속성, 입력창, API 응답)을 받는 지점에서 정리해두면 안쪽 코드는 타입을 의심하지 않아도 된다. 중간중간 `Number()`가 흩어져 있으면 "여기선 숫자인가 문자인가"를 매번 확인해야 한다.

`==`를 쓰면 `5 == "5"`가 `true`라 넘어가지만, 의도치 않은 변환이 숨어버리므로 쓰지 않는다.

---

## M2-4 — cart 배열에 상품 담기

### 문제 — `products`를 클릭 핸들러에서 쓸 수 없었다

```js
async function render() {
    const products = await loadProducts(); // ← 이 안에서만 살아 있다
}

productList.addEventListener("click", () => {
    // 여기서 products 를 쓸 수 없다
});
```

중괄호 `{}` 안에서 `const`/`let`으로 만든 변수는 **그 중괄호 안에서만** 보인다. `render`가 끝나면 `products`는 사라진다.

> 집 안에 둔 물건은 집 안에서만 쓸 수 있다. 밖에서도 쓰려면 밖에 내놓아야 한다.

### 해결 — 바깥으로 꺼낸다

```js
let products = []; // 바깥에 선언

async function render() {
    products = await loadProducts(); // const 를 떼고 바깥 변수에 담는다
}
```

### `let` vs `const` — 이번에 둘 다 나왔다

| 변수       | 선언    | 이유                                                         |
| ---------- | ------- | ------------------------------------------------------------ |
| `products` | `let`   | 빈 배열로 시작했다가 API 결과로 **통째로 갈아끼운다**        |
| `cart`     | `const` | `push`로 **안의 내용만** 바꾼다. 배열 자체를 교체하지 않는다 |

```js
const cart = [];
cart.push(상품); // ✅ 내용을 바꾸는 것
cart = []; // ❌ 통째로 갈아끼우는 것 → TypeError
```

**`const`는 "이 변수가 가리키는 주소를 못 바꾼다"는 뜻**이지 내용물을 못 바꾼다는 뜻이 아니다. 집 주소는 고정이지만 가구는 옮길 수 있는 것과 같다.

M1-12a의 "참조 타입은 주소를 담는다"가 여기서 그대로 쓰인다. `cart`에 담긴 것은 배열 자체가 아니라 **배열의 주소**이므로, 주소가 바뀌지 않는 한 `const`로 충분하다.

> **멘토님 숙제 "let을 쓰는 케이스"가 이 코드에서 나왔다.** 교재 예제가 아니라 실제로 필요해서 쓰게 된 경우다.

### `cart`에 무엇을 담을 것인가

상품 **객체 전체**를 담기로 했다. M4 장바구니 화면에서 이미지 · 브랜드 · 가격이 모두 필요한데, id만 갖고 있으면 그때 다시 찾아와야 하기 때문이다.

> dummyjson 상품 객체에는 `description`, `reviews`, `images`, `meta` 등 쓰지 않을 필드가 많다. M3에서 저장소에 담을 때 다시 검토한다.

### 완성된 코드

```js
const cart = [];

productList.addEventListener("click", (event) => {
    const clicked = event.target;

    if (clicked.classList.contains("product-card__add")) {
        const productId = Number(clicked.dataset.id);
        const product = products.find((p) => p.id === productId);
        cart.push(product);
    }
});
```

`Number()`가 없으면 `find`가 **에러 없이** `undefined`를 돌려준다. 이유는 위 "dataset으로 꺼낸 값은 항상 문자열이다" 항목 참고.

### 콜백 매개변수 이름

```js
products.find((product) => product.id === productId); // 동작은 하지만 읽기 어렵다
products.find((p) => p.id === productId); // 관례
```

콜백 매개변수는 **그 괄호 안에서만 살다 사라지는 임시 이름**이라 짧아도 된다. 반대로 오래 쓸 변수는 길어도 명확한 편이 낫다. **수명이 짧을수록 이름도 짧게.**

---

## M2-5 — 헤더 숫자를 갱신하는 함수

```js
const cartCounter = document.querySelector(".cart-button__count");

function updateCartCount() {
    cartCounter.textContent = cart.length;
}
```

### 요소는 한 번만 찾아서 변수에 담는다

함수가 호출될 때마다 `querySelector`를 다시 돌리면 매번 문서 전체를 뒤진다. 자주 쓰는 번호를 단축번호에 저장해두는 것과 같다.

### 글자를 바꾸는 속성 세 가지

| 속성          | 하는 일                                 |
| ------------- | --------------------------------------- |
| `innerHTML`   | 문자열을 **HTML로 해석**해서 넣는다     |
| `textContent` | 문자열을 **글자 그대로** 넣는다         |
| `innerText`   | 글자를 넣되 **화면에 보이는 모양** 기준 |

```js
el.innerHTML = "<b>3</b>"; // 굵은 3   (태그가 살아남)
el.textContent = "<b>3</b>"; // <b>3</b> (글자 그대로)
```

**넣으려는 것이 태그면 `innerHTML`, 글자면 `textContent`.**

`render()`에서 `innerHTML`을 쓴 것은 실제로 `<li>` 태그를 만들어야 했기 때문이고, 숫자 하나를 넣는 데는 `textContent`가 맞다.

`innerHTML`은 바깥에서 들어온 값(사용자 입력, API 응답)을 넣을 때 **스크립트가 섞여 들어올 수 있다.** 실무에서 `innerHTML`을 조심하라고 하는 이유다. 기본값은 `textContent`.

## M2-6 — 담기와 헤더 숫자 연결

```js
cart.push(product);
updateCartCount();
```

이 한 줄로 **떨어져 있는 두 영역이 하나의 데이터를 통해 연결된다.**

```
담기 클릭 → cart 변경 → updateCartCount() → 헤더 반영
            └─ 데이터 ─┘   └─ 화면 갱신 ─┘
```

M5에서 "상태 중심으로 재구성"할 때 이 모양이 그대로 커진다. **데이터를 바꾸고 화면 갱신 함수를 부른다** — 프레임워크가 하는 일도 본질은 같다.

### 함수 선언식의 호이스팅

```js
productList.addEventListener("click", ...);   // 여기서 호출
function updateCartCount() { ... }            // 정의는 아래
```

정의보다 위에서 호출하는데 동작한다.

```js
// 함수 선언식 — 호이스팅된다
sayHi(); // ✅
function sayHi() {}

// 함수 표현식 — 그 줄이 실행된 뒤부터
sayHi(); // ❌ ReferenceError
const sayHi = () => {};
```

**호이스팅** — 함수 선언식은 파일을 읽을 때 미리 등록되어, 적힌 위치보다 위에서도 부를 수 있다.

다만 **지금 코드는 어느 쪽이어도 동작한다.** `updateCartCount()`를 부르는 시점이 "클릭했을 때"라서 그때쯤이면 파일이 이미 다 실행된 뒤다. **차이는 즉시 호출할 때 드러난다.**

---

## 참조 확인 — cart와 products는 같은 객체였다

```js
console.log(cart[0] === products.find((p) => p.id === cart[0].id)); // true
```

`cart.push(product)`는 **주소를 한 번 더 적은 것**이다. 복사본이 아니다.

```
products  [ ●———, ●———, ●——— ]
              │
              ↓  주소만 베낌
cart      [ ●——— ]
```

`map`은 그래도 **새 배열이라는 상자**는 만들었다(M1-12b). 지금은 상자조차 거치지 않았다.

### 증명

```js
cart[0].quantity = 99;
products.find((p) => p.id === cart[0].id).quantity; // 99
```

`cart`만 건드렸는데 `products`가 같이 바뀐다.

### M2-7에서 터지는 지점

```
1. 상품 A 담기      → cart에 A, 수량 1   (products의 A에도 quantity 1이 생김)
2. 장바구니 비우기   → cart = []          (products의 A엔 quantity 1이 그대로 남음)
3. 상품 A 다시 담기  → find로 찾은 A에 이미 quantity 1
                    → +1 하면 2가 됨  ❌ 처음 담았는데 수량이 2
```

**에러는 나지 않고 숫자만 조용히 틀린다.** M1-12d에 적어둔 그대로다.

### 대응 (M2-7에서 진행)

`cart`에는 `products`와 분리된 객체를 넣는다. 전개 구문으로 복사한 뒤 `quantity`를 얹는다.

---

## M2-7 — 동일 상품 재담기 시 수량만 증가

### 완성된 코드

```js
const productId = Number(clicked.dataset.id);
const product = products.find((p) => p.id === productId);
const cartItem = cart.find((item) => item.id === productId);

if (cartItem) {
    cartItem.quantity += 1;
} else {
    cart.push({ ...product, quantity: 1 });
}
```

### 분기를 `push` 앞에 두어야 한다

처음에는 `cart.push(product)`를 남겨둔 채 그 뒤에 분기를 붙였다. **방금 넣었으니 조건은 항상 참**이고 `else`는 실행되지 않는다.

> 물건을 카트에 넣고 나서 "이거 카트에 있나?" 하고 확인하는 셈이다.

`push`는 "없을 때만" 실행되어야 하므로 **분기 안으로 들어가야** 한다.

### 비교는 객체가 아니라 `id`로 한다

처음에는 이렇게 썼다.

```js
cart.find((p) => p === product)    // 객체 주소 비교
```

이 시점에는 `cart`에 `product`의 주소를 그대로 넣고 있었으므로 `true`가 나왔다. 그런데 아래에서 **복사본을 넣기 시작하면 `cart` 안 객체와 `product`는 서로 다른 객체**가 되어 영원히 `false`가 된다. 같은 상품을 다시 담아도 "없다"고 판단해 항목이 계속 쌓인다.

```js
cart.find((item) => item.id === productId)   // id 비교
```

> 사람을 알아볼 때 얼굴이 아니라 주민번호로 확인하는 것과 같다. **주소가 달라져도 유지되는 기준**이 필요하다.

M1-12a의 "참조 타입은 주소를 비교한다"가 그대로 적용되는 지점이다.

### `find`가 돌려준 것은 `cart` 안의 그 객체다

```js
if (cartItem) {
    cartItem.quantity += 1;    // cart 에 다시 넣어줄 필요가 없다
}
```

`find`는 사본이 아니라 **요소 자체**를 돌려준다(M1-12c). 그래서 `cartItem`을 고치면 `cart`도 함께 바뀐다.

**같은 참조라는 성질을, 한쪽에서는 막고 한쪽에서는 활용한다.**

| 연결 | 처리 |
|---|---|
| `cart` ↔ `products` | **끊는다** — 전개 구문으로 복사 |
| `cartItem` ↔ `cart` | **살린다** — 직접 수정하면 반영됨 |

참조는 좋고 나쁜 것이 아니라 **어디까지 연결되어 있는지 알고 쓰느냐**의 문제다.

### 전개하면서 속성 덧붙이기

```js
{ ...product, quantity: 1 }
```

중괄호 안에서 펼친 뒤 새 속성을 이어 쓴다. **같은 키가 겹치면 나중에 쓴 쪽이 남는다.**

```js
{ ...product, quantity: 1 }   // 뒤의 quantity 가 이김
{ quantity: 1, ...product }   // product 에 quantity 가 있으면 그것이 덮어씀
```

### 겪은 에러 — quantity 가 NaN

②를 먼저 만들고 ③을 미뤄둔 상태에서 같은 상품을 두 번 담았더니 `quantity`가 `NaN`이 되었다.

```js
cart.push(product);        // quantity 없는 원본을 그대로 넣음
cartItem.quantity += 1;    // undefined + 1  →  NaN
```

**`NaN`** — *Not a Number*. "숫자가 아니다"라는 뜻의 **숫자 타입 값**이다. 숫자로 계산할 수 없는 연산을 했을 때 나오며 **에러가 나지 않는다.**

```js
undefined + 1    // NaN
"안녕" * 2        // NaN
```

> 계산기에 글자를 넣고 더하기를 누른 것과 같다. 에러를 내는 대신 "이건 숫자가 아니다"라는 답을 돌려준다.

**`NaN`을 보면 숫자가 아닌 값을 숫자처럼 계산한 것이므로, 그 변수를 먼저 찍어본다.**

③에서 `quantity: 1`을 붙이면서 해결됐다. **수량 증가와 복사는 한 쌍**이다. 복사본에 `quantity`를 만들어 넣어야 더할 대상이 생긴다.

### 확인 — 어디까지 분리되었나

```js
// 겉은 분리됨
cart[0] === products.find((p) => p.id === cart[0].id)   // false
cart[0].quantity = 99;
products.find((p) => p.id === cart[0].id).quantity      // undefined

// 속은 여전히 공유됨
cart[0].reviews === products.find((p) => p.id === cart[0].id).reviews   // true
cart[0].images  === products.find((p) => p.id === cart[0].id).images    // true
```

```
products[0]                      cart[0]
┌─────────────────┐             ┌─────────────────┐
│ id: 1           │             │ id: 1           │   ← 값 복사
│ price: 9.99     │             │ price: 9.99     │   ← 값 복사
│ quantity: ─     │             │ quantity: 1     │   ← 새로 추가
│ reviews: ●──────┼──────┬──────┼─ reviews: ●     │   ← 주소 복사
│ images:  ●──────┼───┐  │      │  images:  ●     │
└─────────────────┘   │  │      └─────────────────┘
                      │  │
                   ┌──┴──┴──┐
                   │ 같은 배열 │
                   └─────────┘
```

전개 구문은 **한 겹만** 복사한다(얕은 복사, M1-12b). `images` · `reviews` · `tags` · `meta` · `dimensions` 는 참조 타입이라 주소가 옮겨 담긴다.

**지금은 문제가 되지 않는다.** 이 값들을 읽어서 보여주기만 하고 고치지 않기 때문이다. 위험해지는 것은 수정할 때다.

```js
cart[0].images.push("새이미지");   // products 쪽도 바뀜
cart[0].reviews.sort(...);         // sort 는 원본을 바꾸는 메서드 (M1-12d)
```

완전히 분리하려면 `structuredClone(product)` 같은 깊은 복사가 필요하지만, 느리고 쓰지 않는 필드까지 복제한다. **M3에서 저장할 필드를 추릴 때 자연스럽게 정리될 부분이다.**

---

## M2-8 — 뱃지 기준 결정

### 선택지

| | 보여주는 것 | A×3, B×2일 때 |
|---|---|---|
| 상품 종류 수 | 장바구니에 몇 종류가 있나 | `2` |
| 총 수량 | 전부 몇 개를 담았나 | `5` |

### 결정 — 상품 종류 수

실제 서비스(무신사)를 확인해보니 뱃지에 **종류 수**를 쓰고 있었고, 수량은 장바구니 상세에서 품목별로 보여주고 있었다.

**뱃지 숫자와 장바구니를 열었을 때 보이는 줄 수가 일치한다**는 점이 판단 근거다.

```
뱃지 2  →  열어보면 줄 2개
              상품 A ─ 수량 3
              상품 B ─ 수량 2
```

같은 정보를 두 곳에서 다르게 세지 않는다. **화면마다 역할을 나눈다** — 뱃지는 "몇 개 담겼나", 상세는 "각각 몇 개인가".

### 코드 변경 없음

```js
// 뱃지는 상품 종류 수를 표시한다. 수량은 장바구니 상세에서 품목별로 보여준다.
function updateCartCount() {
    cartCounter.textContent = cart.length;
}
```

`cart.length`가 이미 항목 개수이므로 바꿀 것이 없다. 태스크가 "결정"이지 "변경"이 아니었다.

**판단 근거는 주석으로 남겼다.** 코드만 봐서는 `cart.length`가 왜 종류 수인지 알 수 없기 때문이다.

> 코드가 *무엇을 하는지*가 아니라 **왜 그렇게 정했는지**를 적은 주석은 코드가 바뀌지 않는 한 낡지 않는다.

### 총 수량으로 바꾼다면 (선택하지 않음)

```js
cart.reduce((acc, cur) => acc + cur.quantity, 0);
//                                            ↑ 시작값 필수
```

시작값을 빼면 **빈 장바구니에서 TypeError가 난다**(M1-12c). 뱃지는 빈 상태에서 가장 먼저 호출되는 함수라 바로 걸린다.

---

## 구조 정리 — 최상위 진입점 도입

**배경**: 2026-11-05 멘토 피드백 — "현재 작성한 스크립트는 기능이 나열된 형태인데, 최상위가 컨트롤하는 형식으로 작성해보기."

2026-10-22 회차에서 미뤄두었던 질문("한 파일 안에서의 정리 기준")에 대한 답에 해당한다.

### 기존 구조의 문제

선언과 실행이 순서 없이 섞여 있었다.

| 위치 | 내용 |
|---|---|
| 7~35행 | 사용하지 않는 샘플 데이터 |
| 37~63행 | 함수 |
| 65~67행 | 변수 선언 |
| 70~93행 | 함수 |
| 94행 | **실행** — `render()` |
| 96~102행 | 주석 처리된 학습용 코드 |
| 104행 | 변수 선언 |
| 106~120행 | **실행** — `addEventListener` |
| 123~125행 | 함수 |

변수 → 함수 → 실행 → 변수 → 실행 → 함수 순으로 반복된다. 파일을 처음 보는 사람은 **실행되는 코드가 어디인지 파악하기 위해 전체를 훑어야** 한다.

### 적용한 구조

```
1. 요소    DOM 참조
2. 상태    데이터
3. 함수    정의만, 실행 없음
4. 시작    init() 정의 및 호출
```

순서에는 의존 관계가 반영되어 있다. 함수가 요소와 상태를 사용하므로 그것들이 먼저 오고, `init`은 위에 정의된 것들을 조립하므로 마지막에 온다.

### 진입점(entry point)

프로그램이 시작되는 단일 지점을 가리킨다. C#의 `Program.cs`, Java의 `main()`이 같은 역할을 한다.

```js
function init() {
    productList.addEventListener("click", handleProductListClick);
    render();
}

init();
```

정리 후 **파일에서 스스로 실행되는 코드는 `init()` 한 줄**이다. 나머지는 모두 선언이다. `init` 두 줄만 읽으면 이 화면이 무엇으로 시작하는지 파악할 수 있다.

### 진행 단계

동작을 바꾸지 않는 작업이므로 단계마다 화면을 확인하고 커밋했다.

| 커밋 | 내용 |
|---|---|
| `1707cb6` | 사용하지 않는 코드 제거 (샘플 데이터, 주석 처리된 학습 코드) |
| `cddccd9` | 흩어진 요소·상태 선언을 파일 상단으로 이동 |
| `268496a` | 익명 이벤트 핸들러를 이름 있는 함수로 분리 |
| `e01f987` | `init` 생성 후 실행 코드 이동 |

세 번째 단계가 네 번째를 가능하게 한다. 핸들러에 이름이 있어야 `init`에서 `addEventListener("click", handleProductListClick)`로 연결할 수 있기 때문이다.

결과적으로 125줄에서 91줄로 줄었다.

### `init` 내부의 실행 순서

```js
productList.addEventListener("click", handleProductListClick);   // 1
render();                                                         // 2
```

순서를 바꾸어도 동작한다. `render()`가 `await`에서 대기하는 동안 리스너가 등록되기 때문이다. 다만 현재 순서가 더 안전하다. 리스너를 먼저 등록하면 카드가 그려지기 전의 클릭을 고려할 필요가 없다.

**이벤트 위임을 사용했기 때문에 가능한 순서다.** 버튼마다 리스너를 등록하는 방식이었다면 대상이 존재해야 하므로 `render()` 이후여야 한다. (→ M2-3)

### 리팩터링의 전제

리팩터링은 **동작을 바꾸지 않고 구조만 바꾸는 작업**이다. 따라서 각 단계 후 화면이 동일하게 동작하는지 확인하는 과정이 필수다. 단계를 나누어 커밋하면 문제가 생겼을 때 직전 상태로 되돌릴 수 있고, 커밋 이력 자체가 작업 순서를 설명한다.

커밋 타입 `refactor:`는 기능 변경이 없음을 의미한다.

### 보류한 사항

`render()`는 데이터 조회와 화면 렌더링을 함께 수행한다.

```js
async function render() {
    products = await loadProducts();   // 데이터 조회
    productList.innerHTML = ...;       // 화면 렌더링
}
```

M5에서 검색·필터를 도입하면 데이터는 유지한 채 화면만 다시 그려야 하므로 분리가 필요해진다. 현재는 두 동작이 항상 함께 일어나므로 분리하지 않는다. **사용되지 않을 유연성을 미리 만들지 않는다.**

---

## M3-1 ~ M3-4 — localStorage로 장바구니 유지

### 문제

`cart`는 JS 변수이므로 메모리에만 존재한다. 새로고침하면 페이지가 처음부터 다시 실행되고 `cart`도 빈 배열로 초기화된다. 담아둔 상품이 사라진다.

### 브라우저 저장소

서버가 아니라 방문자의 브라우저에 데이터를 보관하는 수단이다. `localStorage`는 그중 하나이며 세 개의 메서드를 쓴다.

```js
localStorage.setItem("키", "값");    // 저장
localStorage.getItem("키");          // 읽기, 없으면 null
localStorage.removeItem("키");       // 삭제
```

개발자도구 Application 탭 > Storage > Local Storage 에서 저장된 내용을 직접 확인할 수 있다.

### 문자열만 저장된다

`setItem`은 값이 문자열이 아니면 문자열로 변환해 저장한다. 객체를 그대로 넘기면 내용이 사라진다.

```js
localStorage.setItem("cart", cart);
// 저장된 값: [object Object]
```

평범한 객체의 기본 문자열 표현이 `"[object Object]"`이기 때문이다. 내용과 무관하게 항상 같은 값이 나온다.

```js
String({ id: 1, title: "샴푸" })    // "[object Object]"
String({ 아무거나: "뭐든" })         // "[object Object]"
```

배열이면 요소마다 변환한 뒤 쉼표로 이어붙인다. 항목이 두 개면 `[object Object],[object Object]`가 된다. **M1-7에서 `join("")`을 빼면 쉼표가 들어갔던 것과 같은 규칙**이다.

이 성질은 `dataset`에서 꺼낸 값이 항상 문자열이었던 것(M2-3)과 같은 맥락이다. 저장소와 HTML 속성은 모두 문자열만 다룬다.

### JSON

*JavaScript Object Notation*. 객체와 배열을 문자열로 표현하는 형식이다.

```js
JSON.stringify([{ id: 1, title: "샴푸" }])
// '[{"id":1,"title":"샴푸"}]'
```

| 메서드 | 방향 |
|---|---|
| `JSON.stringify(값)` | 객체·배열 → 문자열 |
| `JSON.parse(문자열)` | 문자열 → 객체·배열 |

M1-5의 `response.json()`이 서버에서 받은 JSON 문자열을 객체로 바꾸는 작업이었다. **저장은 그 반대 방향**이다.

```
서버 → 브라우저     JSON 문자열 → 객체      response.json()
브라우저 → 저장소   객체 → JSON 문자열      JSON.stringify()
```

### 저장값이 없을 때

`getItem`은 키가 없으면 `null`을 반환한다. 처음 방문한 사용자나 시크릿 모드가 이 상태다.

여기서 주의할 점은 **`JSON.parse(null)`이 에러를 내지 않는다**는 것이다.

```js
JSON.parse(null)     // null
```

`JSON.parse`는 인자를 먼저 문자열로 변환하는데, `String(null)`은 `"null"`이고 이는 유효한 JSON이므로 정상적으로 파싱되어 `null`이 나온다.

**조용히 통과하는 것이 문제다.** `cart`에 `null`이 들어가도 그 시점에는 아무 일도 일어나지 않고, 이후 `cart.find(...)`를 호출할 때 `TypeError`가 발생한다. 원인과 증상이 떨어져 있어 추적이 어렵다. M2-7의 `NaN`과 같은 성격이다.

### 기본값 지정 — `||` 와 `??`

#### `||`는 불린을 반환하지 않는다

`||`는 참·거짓을 판정하는 연산자가 아니라 **두 피연산자 중 하나를 골라 그대로 반환하는** 연산자다.

```js
"가" || "나"     // "가"
0 || "나"       // "나"
null || []      // []
```

규칙은 "왼쪽이 참으로 취급되면 왼쪽을, 아니면 오른쪽을 반환한다"이다.

`if (a || b)`가 "또는"처럼 보였던 이유는, `||`가 **골라준 값**을 `if`가 참·거짓으로 판정하기 때문이다. 하나의 동작이 조건문에서는 "또는"으로, 대입문에서는 "기본값"으로 쓰인다.

#### `??` — 널 병합 연산자

왼쪽이 **`null` 또는 `undefined`일 때만** 오른쪽을 반환한다.

| 왼쪽 값 | `왼쪽 \|\| []` | `왼쪽 ?? []` |
|---|---|---|
| `null` | `[]` | `[]` |
| `undefined` | `[]` | `[]` |
| `0` | `[]` | `0` |
| `""` | `[]` | `""` |
| `false` | `[]` | `false` |

`||`는 거짓으로 취급되는 값 여섯 가지를 모두 밀어내고, `??`는 "없는 값" 두 가지만 밀어낸다.

#### `??`를 선택한 이유

막으려는 상황은 "저장된 적이 없다" 한 가지다. `||`로도 동작하지만 `0`이나 `""`까지 기본값으로 바꿔버리므로 의도보다 넓다. **"없을 때만 기본값"이라는 의도를 정확히 표현하는 쪽은 `??`**다.

참고로 `&&`는 `||`와 반대로 고른다. 왼쪽이 참이면 오른쪽을, 거짓이면 왼쪽을 반환한다.

### 적용 결과

```js
// 저장 — 분기 바깥에 한 번만
localStorage.setItem("cart", JSON.stringify(cart));
updateCartCount();

// 복원 — init 에서
cart = JSON.parse(localStorage.getItem("cart")) ?? [];
updateCartCount();
```

`cart`를 `const`에서 `let`으로 변경했다. 저장값을 읽어 **배열을 통째로 교체**하므로 재할당이 필요하다. M2-4에서 `products`를 `let`으로 둔 것과 같은 기준이다.

`const`를 유지한 채 `cart.push(...저장값)`으로 내용만 채우는 방법도 있으나, "읽어온 값을 그대로 사용한다"는 의도는 재할당 쪽이 더 직접적으로 드러난다.

### `init` 내부 실행 순서 조정

정리 직후의 순서는 다음과 같았다.

```js
function init() {
    productList.addEventListener("click", handleProductListClick);
    render();

    cart = JSON.parse(localStorage.getItem("cart")) ?? [];
    updateCartCount();
}
```

동작에는 문제가 없으나 **코드를 읽는 순서와 실제 실행 순서가 다르다.** `render()`는 비동기 함수이므로 `await`를 만나면 일단 반환되고, 그동안 아래 두 줄이 먼저 실행된다.

| 읽는 순서 | 실제 실행 순서 |
|---|---|
| 1. `render()` | 1. `render()` 시작 → `await`에서 중단 |
| 2. `cart` 복원 | 2. `cart` 복원 |
| 3. `updateCartCount()` | 3. `updateCartCount()` |
| | 4. `render()` 재개 → 카드 렌더링 |

복원을 앞으로 옮기면 읽는 순서와 실행 순서가 일치하고, "상태를 먼저 복원한 뒤 화면을 그린다"는 의도도 분명해진다. 아래와 같이 조정했다.

```js
function init() {
    cart = JSON.parse(localStorage.getItem("cart")) ?? []; // 저장된 장바구니 복원
    updateCartCount(); // 헤더 반영

    productList.addEventListener("click", handleProductListClick);
    render(); // 상품 목록 그리기
}
```

빈 줄로 "상태 복원"과 "화면 시작" 두 단계를 구분했다.

### 다음 — M3-5

저장 코드가 현재 `handleProductListClick` 한 곳에만 있다. M4에서 수량 변경·삭제가 추가되면 같은 호출이 여러 곳에 반복된다. `saveCart` · `loadCart` 함수로 분리하는 것이 M3-5의 내용이며, 이후 `sessionStorage` · `cookie` 버전으로 교체하기 위한 준비이기도 하다.

---

## M3-5 ~ M3-10 — 저장소 교체와 비교

비교 결과와 최종 선택은 `docs/STORAGE.md`에 별도로 정리했다. 여기에는 구현 과정에서 배운 문법과 판단을 남긴다.

### M3-5 — 저장·복원을 함수로 분리

저장 코드가 `handleProductListClick`에, 복원 코드가 `init`에 각각 흩어져 있었다. 두 동작을 함수로 묶었다.

```js
function saveCart() {
    localStorage.setItem("cart", JSON.stringify(cart));
}

function loadCart() {
    return JSON.parse(localStorage.getItem("cart")) ?? [];
}
```

이후 `sessionStorage`·`cookie`로 교체할 때 **이 두 함수 안만 고치면 되고 호출하는 쪽은 바뀌지 않는다.** 실제로 `sessionStorage` 교체는 두 줄 수정으로 끝났다.

회사 코드의 `IRedisFavoriteRepository`와 같은 구조다. `MypageController`가 인터페이스만 알고 Redis를 모르듯, `init`은 `loadCart()`만 알고 `localStorage`를 모른다. **바뀔 수 있는 부분을 한 곳에 모아둔다**는 점이 같다.

#### 대입형과 반환형

처음에는 `loadCart`가 바깥 변수 `cart`를 직접 수정했다.

```js
function loadCart() {
    cart = JSON.parse(...) ?? [];   // 읽기 + 대입
}
```

반환형으로 변경했다.

```js
function loadCart() {
    return JSON.parse(...) ?? [];   // 읽기만
}

// init 에서
cart = loadCart();
```

두 가지 이유가 있다.

1. **`cart`가 바뀌는 지점이 호출부에 드러난다.** 나중에 `cart`가 예상치 못한 값이 되었을 때 `cart =`로 검색하면 변경 지점을 모두 찾을 수 있다. 대입형은 함수 내부까지 확인해야 한다.
2. **같은 파일의 `loadProducts()`와 형태가 일치한다.** `products = await loadProducts();`와 `cart = loadCart();`가 같은 모양이 된다.

### M3-7 — 쿠키 구현

#### 템플릿 리터럴은 백틱에서만 동작한다

처음 작성한 코드가 저장은 되는데 값이 이상했다.

```js
document.cookie = "cart=$encodeURIComponent(Json.strigify(cart)); path=/;";
```

세 가지가 어긋나 있었다.

| 문제 | 수정 |
| --- | --- |
| 큰따옴표 안에서는 `${}`가 치환되지 않는다 | 백틱 사용 |
| `$` 뒤에 중괄호가 없다 | `${...}` |
| `Json.strigify` 오타 | `JSON.stringify` |

**에러가 나지 않은 것이 문제였다.** 백틱이 아니어서 전체가 글자로 취급됐고, `JSON.stringify`는 실행조차 되지 않았다. 템플릿 리터럴 안이었다면 `Json is not defined`가 떴을 것이다.

#### 쿠키는 메서드가 없다

```js
document.cookie = "a=1";
document.cookie = "b=2";
document.cookie;          // "a=1; b=2"
```

대입처럼 보이지만 덮어쓰기가 아니라 **하나씩 추가**하는 동작이다. 읽을 때는 전체가 한 문자열로 나오므로 직접 잘라내야 한다.

```js
const cookies = document.cookie.split("; ");
const cartCookie = cookies.find((item) => item.startsWith("cart="));
```

`"cart="` 뒤의 값을 꺼낼 때 `split("=")`을 쓰면 값 안에 `=`가 있을 경우 조각이 셋 이상으로 나뉜다. `"cart="`가 다섯 글자이므로 `slice(5)`를 썼다.

#### `?? []`로 처리할 수 없는 경우

`localStorage`에서는 한 줄로 끝났다.

```js
return JSON.parse(localStorage.getItem("cart")) ?? [];
```

`getItem`이 `null`을 반환하고 `JSON.parse(null)`도 `null`이므로 `??`가 받아낸다.

쿠키는 다르다. `find`가 `undefined`를 반환하면 **그다음 줄에서 바로 `TypeError`가 난다.**

```js
const cartCookie = cookies.find(...);    // undefined
cartCookie.slice(5);                     // TypeError
```

`?? []`는 "결과가 없을 때"를 막아주지만, 여기서는 "중간에 없어서 진행이 불가능한" 상황이다. **막아야 할 지점이 다르다.** `if (cartCookie)`로 분기했다.

#### 4KB 초과는 조용히 거부된다

상품 2건을 담자 화면에는 2로 표시되는데 새로고침하면 1로 돌아갔다.

원인은 쿠키 용량 한도였다. 상품 객체 전체를 담으면 1건에 약 3,000자이고, 2건이면 6,000자를 넘어 쿠키 한도(약 4,096 bytes)를 초과한다. **`document.cookie` 대입이 에러 없이 무시되어** 이전 값이 그대로 남은 것이다.

M2-4 노트에 "M3에서 저장소에 담을 때 다시 검토한다"고 적어둔 지점이 이것이었다.

### 이번 구간에서 반복된 패턴

M3에서 만난 문제는 모두 **에러 없이 틀리는** 종류였다.

| 증상 | 원인 |
| --- | --- |
| `[object Object]` 저장됨 | `setItem`이 값을 문자열로 변환 |
| `JSON.parse(null)`이 `null` 반환 | `String(null)`이 `"null"`이고 유효한 JSON |
| 쿠키 값이 코드 문자열 그대로 | 백틱이 아니어서 치환되지 않음 |
| 2건째부터 저장 안 됨 | 4KB 초과, 대입이 무시됨 |

**조용히 틀리는 경우는 증상이 나타나는 지점과 원인이 떨어져 있다.** 중간값을 직접 확인하는 습관이 필요하다. 개발자도구 Application 탭과 Network 탭이 그 역할을 한다.

---

## M3 보존 — `document.cookie` 구현 코드

M3에서 세 저장소를 모두 구현해 비교한 뒤 `localStorage`로 확정했다. 쿠키 버전은 한동안 `main.js`에 주석으로 남겨두었으나, M4 작업으로 파일이 길어지면서 **이 문서로 옮기고 `main.js`에서는 제거했다.**

동작하는 코드이며, 비교 결과와 선택 근거는 `docs/STORAGE.md`에 있다. 작성 당시 커밋은 `faa8c14`다.

### 저장

```js
function saveCart() {
    document.cookie = `cart=${encodeURIComponent(JSON.stringify(cart))}; path=/; max-age=604800;`;
}
```

`max-age`는 초 단위이며 604800은 7일이다. `encodeURIComponent`가 필요한 이유는 쿠키 값에 `;`와 `,`, 공백을 그대로 넣을 수 없기 때문이다. JSON 문자열에는 이 문자들이 들어간다.

### 복원

```js
function loadCart() {
    const cookies = document.cookie.split("; ");
    const cartCookie = cookies.find((item) => item.startsWith("cart="));

    if (cartCookie) {
        const cartCookieValue = cartCookie.slice(5);
        return JSON.parse(decodeURIComponent(cartCookieValue));
    } else {
        return [];
    }
}
```

`document.cookie`는 `"a=1; b=2; c=3"` 형태의 **문자열 하나**를 돌려준다. 키로 꺼내는 수단이 없으므로 직접 잘라서 찾아야 한다. `slice(5)`는 `"cart="` 다섯 글자를 건너뛴다.

`localStorage` 버전이 두 줄인 것과 비교된다.

```js
localStorage.setItem("cart", JSON.stringify(cart));
JSON.parse(localStorage.getItem("cart")) ?? [];
```

### 이 코드로 겪은 것

| 증상 | 원인 |
| --- | --- |
| 쿠키에 코드 문자열이 그대로 저장됨 | 큰따옴표로 써서 템플릿 리터럴이 아니었다. `${}`가 치환되지 않았고 **에러도 나지 않았다** |
| 항목 2건부터 저장되지 않음 | 상품 객체 전체를 담아 1건에 약 3,000자. 2건이면 4KB를 넘겨 `document.cookie` 대입이 조용히 무시되었다 |
| `loadCart`가 `undefined` 반환 | `find`로 찾기만 하고 `return`을 빠뜨림 |

**쿠키가 4KB로 제한된 것은 매 요청마다 네트워크로 전송되기 때문이다.** Network 탭에서 `index.html` · `style.css` · `main.js` 요청 모두에 같은 쿠키가 실려 가는 것을 확인했다.
