---
permalink: /
title: ""
excerpt: ""
author_profile: true
redirect_from: 
  - /about/
  - /about.html
---

<span class='anchor' id='about-me'></span>

I am a Ph.D. student in Computer Engineering at the **University of California, Santa Barbara**, proudly advised by [**Prof. Zheng Zhang**](https://web.ece.ucsb.edu/~zhengzhang/), where I also received my M.S. in Computer Engineering. Before that, I received my B.S. in Electronic Information Engineering from **Huazhong University of Science & Technology**.

My research is on **zeroth-order and memory-efficient optimization** — what remains possible when gradients are expensive, unreliable, or simply unavailable. On the machine learning side, I design gradient-free training algorithms that fine-tune large language models at inference-level memory, and work more broadly on optimizers and parameter-efficient methods for large-scale training. On the hardware side, I bring the same machinery to **analog/RF circuit design**, where the simulator is a black box and every evaluation is expensive; I am currently extending this toward uncertainty-aware design under process variations.

I am also broadly interested in **agentic LLMs** — in particular how tool-using agents can be brought into EDA workflows — as well as the **pre- and post-training** of large language models and **hardware/software co-design**.

You can find more details on [Google Scholar](https://scholar.google.com/citations?user=xBvnXWsAAAAJ&hl=en) and my [CV]({{ site.baseurl }}/cv/).

# Education
- *2025.04 - 2028 (expected)*, **Ph.D. in Computer Engineering**, UC Santa Barbara
- *2023.09 - 2025.03*, **M.S. in Computer Engineering**, UC Santa Barbara
- *2019.09 - 2023.06*, **B.S. in Electronic Information Engineering**, Huazhong University of Science & Technology

# News
- *2026.08*: *GRZO: Group-Relative Zeroth-Order Optimization for Large Language Model Fine-Tuning* accepted to Findings of the Association for Computational Linguistics: **EMNLP 2026**.

# Experience
- *2025.06 - 2025.09*, **Software Architect Intern**, [Cadence Design Systems](https://www.cadence.com/), Austin, TX
  - LLM copilot agent for Voltus, Cadence's power-integrity signoff solver: natural-language design intent into verified tool commands, GUI actions, and automated root-cause analysis.
  - On-premise deployment under enterprise data constraints, via retrieval over EDA documentation, parameter-efficient fine-tuning, and teacher-to-student distillation.

# Publications

## Circuit Design Optimization
{: .pub-group .pub-group--circuit}

<div class='paper-box'><div class='paper-box-image'><div><div class="badge badge--review">Under review</div><img src='{{ site.baseurl }}/images/zomcsgd.png' alt="ZO-MC-SGD" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[Simulation-Efficient Analog Circuit Yield Optimization via Monte Carlo Zeroth-Order Gradient Estimation]({{ site.baseurl }}/papers/zo-mc-sgd/)

**Liyan Tan**, Yequan Zhao, Ben F. Jamroz, Ari Feldman, Zheng Zhang

<span class="paper-keywords">Analog yield optimization · Process variation · Stochastic zeroth-order optimization</span>

<div class="paper-actions"><a class="pill-btn pill-btn--primary" href="{{ site.baseurl }}/papers/zo-mc-sgd/"><i class="fas fa-book-open" aria-hidden="true"></i> Project page</a><a class="pill-btn" href="https://github.com/LiyanTan111/ZO-MC-SGD"><i class="fab fa-github" aria-hidden="true"></i> Code</a></div>
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge badge--preprint">arXiv 2026</div><img src='{{ site.baseurl }}/images/zoaf.png' alt="ZOAF" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[ZOAF: Towards Efficient Zeroth-Order Optimization for Analog/RF Circuit Design]({{ site.baseurl }}/papers/zoaf/)

**Liyan Tan**, Yequan Zhao, Jinming Lu, Ben F. Jamroz, Ari Feldman, Zheng Zhang

<span class="paper-keywords">Analog/RF circuit sizing · Zeroth-order optimization · Trust-region LP</span>

<div class="paper-actions"><a class="pill-btn pill-btn--primary" href="{{ site.baseurl }}/papers/zoaf/"><i class="fas fa-book-open" aria-hidden="true"></i> Project page</a><a class="pill-btn" href="https://github.com/LiyanTan111/ZOAF"><i class="fab fa-github" aria-hidden="true"></i> Code</a></div>
</div>
</div>

## Machine Learning Optimization
{: .pub-group .pub-group--ml}

<div class='paper-box'><div class='paper-box-image'><div><div class="badge badge--accepted">EMNLP 2026</div><img src='{{ site.baseurl }}/images/grzo.png' alt="GRZO" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[GRZO: Group-Relative Zeroth-Order Optimization for Large Language Model Fine-Tuning]({{ site.baseurl }}/papers/grzo/)

**Liyan Tan**, Yequan Zhao, Yifan Yang, Ruijie Zhang, Xinling Yu, Zheng Zhang

<span class="paper-keywords">LLM fine-tuning · Zeroth-order optimization · Variance reduction</span>

<div class="paper-actions"><a class="pill-btn pill-btn--primary" href="{{ site.baseurl }}/papers/grzo/"><i class="fas fa-book-open" aria-hidden="true"></i> Project page</a><a class="pill-btn" href="https://github.com/LiyanTan111/GRZO-public"><i class="fab fa-github" aria-hidden="true"></i> Code</a></div>
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge badge--preprint">arXiv 2026</div><img src='{{ site.baseurl }}/images/mobilespec.png' alt="MobileSpec" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[Training Specialist LLMs on Your Phone: Forward-Only Optimization via Block-Spectral Coordinates]({{ site.baseurl }}/papers/mobilespec/)

**Liyan Tan**<sup>\*</sup>, Yequan Zhao<sup>\*</sup>, Ziyue Liu, Yupeng Su, Ruijie Zhang, Zheng Zhang <span class="paper-equal">(<sup>\*</sup>equal contribution)</span>

<span class="paper-keywords">On-device LLM training · Forward-only optimization · RLVR</span>

<div class="paper-actions"><a class="pill-btn pill-btn--primary" href="{{ site.baseurl }}/papers/mobilespec/"><i class="fas fa-book-open" aria-hidden="true"></i> Project page</a><a class="pill-btn" href="https://arxiv.org/abs/2611.04797"><i class="ai ai-arxiv" aria-hidden="true"></i> arXiv</a></div>
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge badge--preprint">arXiv 2026</div><img src='{{ site.baseurl }}/images/adaie.png' alt="AdaIE" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[Controlling Action-Head Co-Adaptation to VLM Representation Anisotropy](https://arxiv.org/abs/2611.04006)

Ruijie Zhang, Jiayin Zheng, Yequan Zhao, **Liyan Tan**, Ziyue Liu, Zhengyang Wang, Kunpeng Song, Nathan Zhao, Jian Yao, Yin Zhang, Zheng Zhang

<span class="paper-keywords">Vision-language-action models · Representation geometry · Robot learning</span>

<div class="paper-actions"><a class="pill-btn" href="https://arxiv.org/abs/2611.04006"><i class="ai ai-arxiv" aria-hidden="true"></i> arXiv</a></div>
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge badge--preprint">arXiv 2026</div><img src='{{ site.baseurl }}/images/iapo.png' alt="IAPO" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[IAPO: Input Attribution-Aware Policy Optimization for Tool Use in Small Multimodal Agents](https://arxiv.org/abs/2606.11652)

Yifan Yang, Zhen Zhang, Jiayi Tian, **Liyan Tan**, Zheng Zhang

<span class="paper-keywords">Multimodal Tool Use · Input Attribution · Policy Optimization</span>

<div class="paper-actions"><a class="pill-btn" href="https://arxiv.org/abs/2606.11652"><i class="ai ai-arxiv" aria-hidden="true"></i> arXiv</a></div>
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge badge--accepted">NeurIPS 2026</div><img src='{{ site.baseurl }}/images/fura.png' alt="FuRA" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[FuRA: Full-Rank Parameter-Efficient Fine-Tuning with Spectral Preconditioning](https://arxiv.org/abs/2605.22869)

Yequan Zhao, Ruijie Zhang, **Liyan Tan**, Niall Moran, Tong Qin, Zheng Zhang

<span class="paper-keywords">PEFT · Full-rank adaptation · Spectral preconditioning</span>

<div class="paper-actions"><a class="pill-btn" href="https://arxiv.org/abs/2605.22869"><i class="ai ai-arxiv" aria-hidden="true"></i> arXiv</a></div>
</div>
</div>

<div class='paper-box'><div class='paper-box-image'><div><div class="badge badge--preprint">arXiv 2026</div><img src='{{ site.baseurl }}/images/muon.png' alt="MUON+" width="100%"></div></div>
<div class='paper-box-text' markdown="1">

[MUON+: Towards More Effective Muon via One Additional Normalization Step for LLM Pre-training](https://arxiv.org/abs/2602.21545)

Ruijie Zhang, Yequan Zhao, Ziyue Liu, Zhengyang Wang, Yupeng Su, **Liyan Tan**, Zheng Zhang

<span class="paper-keywords">LLM pre-training · Muon · Normalization</span>

<div class="paper-actions"><a class="pill-btn" href="https://arxiv.org/abs/2602.21545"><i class="ai ai-arxiv" aria-hidden="true"></i> arXiv</a></div>
</div>
</div>
