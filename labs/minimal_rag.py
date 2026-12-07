"""A dependency-free RAG teaching example with lexical retrieval.

The script demonstrates document chunks, metadata, retrieval, evidence IDs,
and the context passed to a future language-model call. It does not contact
an external model; the answer preview is intentionally extractive.
"""

from __future__ import annotations

import math
import re
from collections import Counter
from dataclasses import dataclass


@dataclass(frozen=True)
class Chunk:
    chunk_id: str
    text: str
    source: str
    section: str
    version: str


CHUNKS = [
    Chunk(
        "expense-01",
        "员工应在费用发生后 30 天内提交报销申请。超过 30 天时，需先通过例外审批。",
        "员工报销制度",
        "3.2 提交时限",
        "2026.03",
    ),
    Chunk(
        "expense-02",
        "差旅报销需附交通票据、住宿发票和审批单。缺少票据时，应说明原因并提交补充证明。",
        "员工报销制度",
        "4.1 差旅材料",
        "2026.03",
    ),
    Chunk(
        "leave-01",
        "年假申请应至少提前 3 个工作日提交。连续休假超过 5 个工作日，需要直属负责人和部门负责人批准。",
        "员工请假制度",
        "2.4 年假",
        "2026.02",
    ),
    Chunk(
        "purchase-01",
        "单笔采购预算超过 5000 元时必须比较至少三家供应商。单一来源采购需说明理由并单独审批。",
        "采购管理制度",
        "5.3 供应商选择",
        "2026.01",
    ),
    Chunk(
        "security-01",
        "未公开的产品路线图和客户合同属于机密资料，不得上传到未经批准的第三方服务。",
        "信息安全规范",
        "6.2 数据外发",
        "2026.04",
    ),
    Chunk(
        "travel-01",
        "国内出差住宿标准按城市等级执行。一线城市每晚上限为 600 元，其他城市为 450 元。",
        "差旅管理制度",
        "3.1 住宿标准",
        "2026.03",
    ),
]


QUESTIONS = [
    "报销超过一个月还能提交吗？",
    "年假要提前几天申请？",
    "采购五千元以上需要几家供应商报价？",
    "路线图可以上传到外部工具吗？",
    "住宿一晚可以花 800 元吗？",
    "午餐补贴是多少？",
]


def tokenize(text: str) -> list[str]:
    """Use ASCII words and Chinese character bigrams for a small demo."""
    lowered = text.lower()
    ascii_words = re.findall(r"[a-z0-9]+", lowered)
    chinese_runs = re.findall(r"[\u4e00-\u9fff]+", lowered)
    chinese_tokens: list[str] = []
    for run in chinese_runs:
        if len(run) == 1:
            chinese_tokens.append(run)
        else:
            chinese_tokens.extend(run[index : index + 2] for index in range(len(run) - 1))
    return ascii_words + chinese_tokens


class LexicalIndex:
    def __init__(self, chunks: list[Chunk]) -> None:
        self.chunks = chunks
        self.term_frequencies = [Counter(tokenize(chunk.text)) for chunk in chunks]
        document_frequency: Counter[str] = Counter()
        for frequencies in self.term_frequencies:
            document_frequency.update(frequencies.keys())
        total = len(chunks)
        self.idf = {
            term: math.log((1 + total) / (1 + count)) + 1
            for term, count in document_frequency.items()
        }

    def search(self, query: str, limit: int = 3) -> list[tuple[float, Chunk]]:
        query_terms = set(tokenize(query))
        scored: list[tuple[float, Chunk]] = []
        for chunk, frequencies in zip(self.chunks, self.term_frequencies):
            score = sum(
                self.idf.get(term, 1.0) * frequencies[term]
                for term in query_terms
                if frequencies[term] > 0
            )
            if score > 0:
                scored.append((score, chunk))
        scored.sort(key=lambda item: item[0], reverse=True)
        return scored[:limit]


def build_context(results: list[tuple[float, Chunk]]) -> tuple[str, dict[str, Chunk]]:
    evidence_by_id = {chunk.chunk_id: chunk for _, chunk in results}
    sections = []
    for index, (score, chunk) in enumerate(results, start=1):
        sections.append(
            f"[E{index}] {chunk.source} / {chunk.section} / v{chunk.version}\n"
            f"{chunk.text}\n"
            f"retrieval_score={score:.3f}"
        )
    return "\n\n".join(sections), evidence_by_id


def preview_answer(results: list[tuple[float, Chunk]]) -> str:
    if not results:
        return "资料不足：知识库中没有找到足以回答该问题的内容。"
    score, chunk = results[0]
    if score < 4.0:
        return "资料不足：仅找到弱相关内容，建议改问或转人工。"
    return f"根据资料 [E1]：{chunk.text}\n来源：{chunk.source} - {chunk.section}"


def main() -> None:
    index = LexicalIndex(CHUNKS)
    for question in QUESTIONS:
        results = index.search(question)
        context, evidence = build_context(results)
        print("=" * 72)
        print(f"问题：{question}")
        print(f"证据：{', '.join(evidence) if evidence else '无'}")
        print(f"预览：{preview_answer(results)}")
        print("将送入模型的上下文：")
        print(context if context else "<空>")
        print()


if __name__ == "__main__":
    main()

