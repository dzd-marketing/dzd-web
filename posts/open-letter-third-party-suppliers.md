---
title: "An Open Letter to Third-Party Suppliers: The Hidden Risk in SaaS"
description: "SaaS is quietly enabling cyber attackers and creating a substantial vulnerability that is weakening the global economic system. A call to action for software providers and security practitioners."
author: "Patrick Opet, Chief Information Security Officer"
date: 2025-04-26
tags: ["Cybersecurity", "SaaS", "Third-Party Risk", "Supply Chain Security", "Enterprise Security", "Cloud Security"]
coverImage: "https://www.jpmorganchase.com/content/dam/jpm/corporate/technology/tech-trends/getting-smart-on-cybersecurity.png"
readingTime: "7 min read"
---

## Introduction

The modern **'software as a service' (SaaS)** delivery model is quietly enabling cyber attackers and – as its adoption grows – is creating a substantial vulnerability that is weakening the global economic system.

**This is a call to action.** Software providers, security practitioners, and organizations must work together to address this growing risk before it's too late.

---

## 📑 Table of Contents

1. [Software Providers Must Prioritize Security](#software-providers-must-prioritize-security)
2. [We Must Modernize Security Architecture](#we-must-modernize-security-architecture)
3. [Security Practitioners Must Work Collaboratively](#security-practitioners-must-work-collaboratively)
4. [The Growing Risk in Our Software Supply Chain](#the-growing-risk-in-our-software-supply-chain)
5. [Security Must Be Prioritized](#security-must-be-prioritized)
6. [Security Architecture Must Be Modernized](#security-architecture-must-be-modernized)
7. [This Problem Is Getting Worse, Not Better](#this-problem-is-getting-worse-not-better)
8. [Call to Action](#call-to-action)
9. [Frequently Asked Questions](#frequently-asked-questions)

---

## The Growing Risk in Our Software Supply Chain

**SaaS has become the default** and is often the only format in which software is now delivered, leaving organizations with little choice but to rely heavily on a small set of leading service providers.

### The Concentration Risk Problem

This model embeds **concentration risk into global critical infrastructure**. While SaaS delivers efficiency and rapid innovation, it simultaneously magnifies the impact of any weakness, outage, or breach.

| Traditional Model | SaaS Model |
|-------------------|------------|
| Software distributed across diverse environments | Software concentrated among few providers |
| Each environment had unique security practices | Single breach can ripple through all customers |
| Limited scale of any single breach | Potentially catastrophic systemwide consequences |

> **The Warning Signs:** Over the past three years, JPMorganChase's third-party providers experienced a number of incidents within their environments. These incidents required us to act swiftly and decisively, including isolating compromised providers and dedicating substantial resources to threat mitigation.

---

## Software Providers Must Prioritize Security

**Fierce competition among software providers has driven prioritization of rapid feature development over robust security.**

### The Problem:

- Rushed product releases without comprehensive security built in
- Features often not secured by default
- Repeated opportunities for attackers to exploit weaknesses

### What Must Change:

- ✅ **Comprehensive security should be built in or enabled by default**
- ✅ **Security must be prioritized over rushing features**
- ✅ **Secure and resilient by design must go beyond slogans**

The pursuit of market share at the expense of security exposes entire customer ecosystems to significant risk and will result in an **unsustainable situation for the economic system.**

---

## Security Architecture Must Be Modernized

**SaaS models are fundamentally reshaping how companies integrate services and data — dismantling decades of carefully architected security boundaries.**

### The Traditional Model

In the traditional model, security practices enforced **strict segmentation** between a firm's trusted internal resources and untrusted external interactions using:
- Protocol termination
- Tiered access
- Logical isolation

External interaction layers (APIs, websites) were intentionally separated from a company's core backend systems, applications, and data.

### The Modern Problem

Modern integration patterns dismantle these essential boundaries, relying heavily on modern identity protocols (e.g., OAuth) to create **direct, often unchecked interactions** between third-party services and firms' sensitive internal resources.

### Real-World Example

An AI-driven calendar optimization service integrating directly into corporate email systems through "read only roles" and "authentication tokens" can boost productivity — **yet, if compromised, this direct integration grants attackers unprecedented access to confidential data and critical internal communications.**

### The Architectural Regression

These integration models collapse:
- **Authentication** (verifying identity)
- **Authorization** (granting permissions)

...into overly simplified interactions, effectively creating **single-factor explicit trust** between systems on the internet and private internal resources.

> This undermines fundamental security principles that have proven durability.

---

## This Problem Is Getting Worse, Not Better

### Specific Vulnerabilities Intrinsic to the New Landscape:

| Vulnerability | Description |
|---------------|-------------|
| **Inadequately secured authentication tokens** | Vulnerable to theft and reuse |
| **Software providers gaining privileged access** | Without explicit consent or transparency |
| **Opaque fourth-party vendor dependencies** | Silently expanding risk upstream |
| **Explosive growth of AI agents** | Amplifies and rapidly distributes risks |

### Attackers Are Already Targeting This Weakness

**Microsoft Threat Intelligence** recently documented that Chinese state actors were shifting tactics to target:

> *"Common IT solutions like remote management tools and cloud applications to gain initial access"*

...to their downstream customers.

---

## Call to Action

We stand at a critical juncture. **Providers must urgently reprioritize security**, placing it equal to or above launching new products.

### What Providers Must Do:

| Action | Description |
|--------|-------------|
| **Secure and resilient by design** | Requires continuous, demonstrable evidence that controls are working effectively |
| **Beyond annual compliance checks** | Not simply relying on yearly audits |
| **Secure by default configurations** | Customers should benefit from security built in from the start |
| **Transparency to risks** | Clear communication about vulnerabilities |
| **Management of controls** | Customers need the ability to operate safely within a SaaS delivery model |

### What the Ecosystem Must Address:

There are some solutions available today:

- **Confidential computing** — Protects data in use
- **Customer self-hosting** — Organizations keep control of their infrastructure
- **Bring your own cloud (BYOC)** — Customers can use their own cloud environments

These approaches give organizations stronger controls to protect their data while enabling them to benefit from SaaS solutions.

---

## We Must Modernize Security Architecture

We must establish **new security principles** and implement **robust controls** that enable the swift adoption of cloud services while protecting customers from their providers' vulnerabilities.

### Traditional vs. Modern Approach:

| Traditional | Modern (Needed) |
|-------------|-----------------|
| Network segmentation | Sophisticated authorization methods |
| Tiering | Advanced detection capabilities |
| Protocol termination | Proactive measures to prevent abuse |

### The Most Effective Way to Begin Change:

> **Reject these integration models without better solutions.**

We need:
- Sophisticated authorization methods
- Advanced detection capabilities
- Proactive measures to prevent the abuse of interconnected systems

---

## 🛡️ Key Takeaways

| Insight | Implication |
|---------|-------------|
| SaaS concentration risk is real | One breach can affect millions |
| Security must be built in, not bolted on | Defaults matter |
| Traditional security boundaries are eroding | New approaches needed |
| AI is amplifying the risk | Threats are evolving faster |
| Collaboration is essential | No single organization can solve this alone |

---

## Frequently Asked Questions

### 1. What is the main risk with SaaS?
The main risk is concentration — a single breach at a major provider can ripple through all its customers, creating catastrophic systemwide consequences.

### 2. Why is SaaS security getting worse?
Fierce competition drives rapid feature development over robust security. Many providers rush products without comprehensive security built in or enabled by default.

### 3. How are attackers exploiting SaaS?
Attackers are targeting trusted integration partners — using OAuth tokens, privileged access, and third-party relationships to gain initial access to downstream customers.

### 4. What is OAuth and why is it risky?
OAuth is an identity protocol that allows third-party services to access your data without sharing passwords. If compromised, it can grant attackers direct access to sensitive systems.

### 5. What can organizations do to protect themselves?
Demand secure-by-default configurations, use confidential computing, consider self-hosting or BYOC, and reject integration models that don't provide adequate security controls.

### 6. What should software providers do?
Prioritize security over features, provide transparent risk information, enable secure defaults, and demonstrate controls are working effectively — not just through annual compliance checks.

### 7. Is the government doing anything about this?
Regulators are increasingly focused on supply chain security and third-party risk, but the private sector needs to take proactive action as well.

### 8. What's the most important thing I can do as a customer?
Demand better security from your providers. Don't accept "security as an afterthought." Support vendors that prioritize security and transparency.

---

## 💬 Final Call to Action

> **"The most effective way to begin change is to reject these integration models without better solutions."**

I hope you'll join me in recognizing this challenge and responding **decisively, collaboratively, and immediately.**

*— Patrick Opet, Chief Information Security Officer, JPMorganChase*

---

*This letter was originally published by JPMorganChase and has been adapted for this blog. The views expressed are those of the author and do not necessarily reflect the views of the publication.*
