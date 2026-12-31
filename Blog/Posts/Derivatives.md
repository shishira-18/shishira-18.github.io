---
title: "Derivatives"
line: "In that instant, how fast is it changing?"
topic: AI
date: 2026-12-30
---

What is a derivative? People give us so many definitions, and Wikipedia gives something else. Let's break that concept down today.

Before that, we will learn about change. What is "change"? Anything in the universe that moves from its current state to some other state is change for me.

Example: there is a plant which is 5 cm today, and tomorrow it is 10 cm. (It's an assumption, okay?) That means something has changed, correct? If someone asks me how much it has changed, I will say, "Sir, today it's 5 cm and tomorrow it's 10 cm, so 10 cm - 5 cm = 5 cm is the change."

So I will make one formula for us:

change = new - old

Now we know what change is. Take the same example, and assume today to tomorrow means 24 hours. Now someone asks me for the change per hour: "Shishira, tell me, how much is the plant changing every hour?"

What I will do is simple: (10 - 5) / 24 = about 0.2 cm per hour. This is called the RATE, which here is with respect to time.

Now, will I ask for the minute-by-minute change? No. Second-by-second change? No. I will ask for the instantaneous rate of change, and that is called the derivative. In that instant, how fast is it changing?

Let's make our formula better:

rate of change = (new - old) / (change in input), where new - old is the change in output

Let's assume our change in input is h, which is small. I assume you guys know the function f(x), where x is the input to some random function.

derivative = (f(x + h) - f(x)) / h, as h gets closer to 0

You may ask, "Why division? What is this h?" Let's take one example and understand.

At 10:00, the tap had filled the bucket with 20 litres of water. At 10:02, it had filled 26 litres.

Same formula, okay? Change = new - old = 26 - 20 = 6 litres. Rate = 6 / 2 = 3 litres per minute. Here, h is 2.

f(x + h) means 26 litres, the output I got after adding 2 minutes, and f(x) is 20 litres. If we divide by h, we get the rate per minute.

Let's go deeper. Take a small h and see how the output comes. The rate will vary as it gets closer to the instant rate, and that instant rate is called the derivative.

The tap is slowly opening, so the water flows faster with time.

| 10:00 to | h (min) | Water (litres) | Rate (per min) |
| --- | --- | --- | --- |
| 10:02 | 2 | 26 | 3 |
| 10:01 | 1 | 22.5 | 2.5 |
| 10:00:30 | 0.5 | 21.125 | 2.25 |
| 10:00:06 | 0.1 | 20.205 | 2.05 |
| 10:00:00.6 | 0.01 | 20.02005 | 2.005 |

```try
h: 2 to 1 step 0.1, 1 to 0.1 step 0.05, 0.1 to 0.01 step 0.01
water: 20 + 2*h + 0.5*h^2
rate: (water - 20) / h
({water} - 20) / {h}
= {rate}
```

At 2 minutes the rate was 3, but when I made h smaller, the rate also came close to 2. It's changing; it's not constant.

In the next blog, we will see how it's linked to slope and all.
