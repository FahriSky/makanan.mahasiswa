import numpy as np

RANDOM_INDEX = {
    1: 0.00,
    2: 0.00,
    3: 0.58,
    4: 0.90,
    5: 1.12,
    6: 1.24,
    7: 1.32,
    8: 1.41,
    9: 1.45,
    10: 1.49,
}

# 2. CORE ENGINE FUNCTIONS
def normalize_matrix(matrix: np.ndarray) -> np.ndarray:
    """
    Normalize a pairwise comparison matrix.

    Each element is divided by the sum of its column, so that every
    column in the resulting matrix sums to 1.0.

    Args:
        matrix: (n x n) numpy array, the raw pairwise comparison matrix.

    Returns:
        (n x n) numpy array, column-normalized matrix.
    """
    matrix = np.array(matrix, dtype=float)
    column_sums = matrix.sum(axis=0)

    if np.any(column_sums == 0):
        raise ValueError("Invalid matrix: a column sum is zero, cannot normalize.")

    normalized = matrix / column_sums
    return normalized


def calculate_priority_vector(matrix: np.ndarray) -> np.ndarray:
    """
    Calculate the Priority Vector (weights) of a pairwise comparison matrix.

    Method: normalize the matrix, then average each row.
    This is the standard "eigenvector approximation" method widely
    used in applied AHP implementations (equivalent to the principal
    eigenvector for consistent/near-consistent matrices).

    Args:
        matrix: (n x n) numpy array, raw pairwise comparison matrix.

    Returns:
        1D numpy array of length n; the priority weights (sums to 1.0).
    """
    normalized = normalize_matrix(matrix)
    weights = normalized.mean(axis=1)
    return weights


def calculate_lambda_max(matrix: np.ndarray, weights: np.ndarray) -> float:
    """
    Calculate Lambda Max (principal eigenvalue approximation).

    Formula: lambda_max = average( (A . w)_i / w_i )
    where A is the original (non-normalized) matrix and w is the
    priority vector.

    Args:
        matrix: (n x n) numpy array, raw pairwise comparison matrix.
        weights: 1D numpy array, the priority vector from calculate_priority_vector().

    Returns:
        float, lambda_max.
    """
    matrix = np.array(matrix, dtype=float)
    weighted_sum_vector = matrix @ weights 
    ratios = weighted_sum_vector / weights
    lambda_max = ratios.mean()
    return lambda_max


def calculate_consistency(matrix: np.ndarray, weights: np.ndarray) -> dict:
    """
    Calculate the Consistency Index (CI) and Consistency Ratio (CR).

    CI = (lambda_max - n) / (n - 1)
    CR = CI / RI[n]

    Args:
        matrix: (n x n) numpy array, raw pairwise comparison matrix.
        weights: 1D numpy array, the priority vector.

    Returns:
        dict with keys: n, lambda_max, CI, RI, CR
    """
    n = matrix.shape[0]

    if n not in RANDOM_INDEX:
        raise ValueError(
            f"No Random Index (RI) value defined for n={n}. "
            f"Supported range is n=1 to n=10."
        )

    lambda_max = calculate_lambda_max(matrix, weights)

    if n <= 2:
        ci = 0.0
    else:
        ci = (lambda_max - n) / (n - 1)

    ri = RANDOM_INDEX[n]
    cr = 0.0 if ri == 0 else ci / ri

    return {
        "n": n,
        "lambda_max": lambda_max,
        "CI": ci,
        "RI": ri,
        "CR": cr,
    }


def validate_consistency(cr: float, threshold: float = 0.1) -> bool:
    """
    Validate whether a Consistency Ratio (CR) is acceptable.

    Standard Saaty threshold: CR < 0.1 => matrix is consistent enough
    to be trusted. CR >= 0.1 => pairwise comparisons should be revised.

    Args:
        cr: float, the Consistency Ratio.
        threshold: float, default 0.1 (Saaty's standard cut-off).

    Returns:
        bool, True if consistent (CR < threshold), False otherwise.
    """
    return cr < threshold


def synthesize_final_ranking(criteria_weights: np.ndarray,
                              alternative_weight_matrix: np.ndarray,
                              alternative_names: list,
                              criteria_names: list) -> list:
    """
    Synthesize the final global ranking of alternatives.

    Combines the criteria weights with the per-criterion alternative
    priority vectors to produce one global score per alternative.

    Global Score(alt_i) = sum_over_criteria( criteria_weight_j * alt_score_ij )

    Args:
        criteria_weights: 1D array (length = num_criteria), weight of each criterion.
        alternative_weight_matrix: 2D array, shape (num_alternatives, num_criteria).
            Column j = the priority vector of alternatives under criterion j.
        alternative_names: list of alternative labels (row order must match matrix rows).
        criteria_names: list of criteria labels (column order must match matrix columns
            and match the order of criteria_weights).

    Returns:
        List of dicts sorted descending by global score:
        [{"alternative": name, "score": value, "rank": position}, ...]
    """
    criteria_weights = np.array(criteria_weights, dtype=float)
    alternative_weight_matrix = np.array(alternative_weight_matrix, dtype=float)

    if alternative_weight_matrix.shape[1] != criteria_weights.shape[0]:
        raise ValueError(
            "Shape mismatch: alternative_weight_matrix columns must equal "
            "the number of criteria_weights."
        )

    global_scores = alternative_weight_matrix @ criteria_weights

    results = [
        {"alternative": name, "score": float(score)}
        for name, score in zip(alternative_names, global_scores)
    ]

    results.sort(key=lambda x: x["score"], reverse=True)
    for idx, item in enumerate(results, start=1):
        item["rank"] = idx

    return results

# 3. HIGH-LEVEL WRAPPER (convenience function for one matrix)
def run_ahp_pipeline(matrix: np.ndarray, labels: list, name: str = "Matrix") -> dict:
    """
    Run the full AHP pipeline (normalize -> weights -> CI/CR -> validation)
    for a single pairwise comparison matrix, and return a structured result.

    Args:
        matrix: (n x n) raw pairwise comparison matrix.
        labels: list of n labels (criteria or alternative names, matching matrix order).
        name: display name for this matrix (for logging/printing purposes).

    Returns:
        dict containing normalized_matrix, weights, consistency stats, and validity.
    """
    matrix = np.array(matrix, dtype=float)
    n = matrix.shape[0]

    if matrix.shape[0] != matrix.shape[1]:
        raise ValueError(f"[{name}] Matrix must be square. Got shape {matrix.shape}.")
    if len(labels) != n:
        raise ValueError(f"[{name}] Number of labels ({len(labels)}) must match matrix size ({n}).")

    normalized = normalize_matrix(matrix)
    weights = calculate_priority_vector(matrix)
    consistency = calculate_consistency(matrix, weights)
    is_valid = validate_consistency(consistency["CR"])

    return {
        "name": name,
        "labels": labels,
        "raw_matrix": matrix,
        "normalized_matrix": normalized,
        "weights": weights,
        "lambda_max": consistency["lambda_max"],
        "CI": consistency["CI"],
        "RI": consistency["RI"],
        "CR": consistency["CR"],
        "is_consistent": is_valid,
    }
# 4. PRINTING / REPORTING HELPERS
def print_section(title: str):
    print("\n" + "=" * 70)
    print(f" {title}")
    print("=" * 70)


def print_matrix(matrix: np.ndarray, labels: list, title: str = ""):
    if title:
        print(f"\n-- {title} --")
    header = "        " + "".join(f"{lbl:>10}" for lbl in labels)
    print(header)
    for lbl, row in zip(labels, matrix):
        row_str = "".join(f"{val:>10.4f}" for val in row)
        print(f"{lbl:<8}{row_str}")


def print_pipeline_result(result: dict):
    print_section(f"AHP RESULT: {result['name']}")
    print_matrix(result["raw_matrix"], result["labels"], "Raw Pairwise Comparison Matrix")
    print_matrix(result["normalized_matrix"], result["labels"], "Normalized Matrix")

    print("\n-- Priority Vector (Weights) --")
    for lbl, w in zip(result["labels"], result["weights"]):
        print(f"  {lbl:<10}: {w:.4f}")

    print("\n-- Consistency Check --")
    print(f"  Lambda Max (λmax) : {result['lambda_max']:.4f}")
    print(f"  n                 : {len(result['labels'])}")
    print(f"  CI                : {result['CI']:.4f}")
    print(f"  RI                : {result['RI']:.4f}")
    print(f"  CR                : {result['CR']:.4f}")

    if result["is_consistent"]:
        print(f"  STATUS            : CONSISTENT (CR = {result['CR']:.4f} < 0.10) OK")
    else:
        print(f"  STATUS            : NOT CONSISTENT (CR = {result['CR']:.4f} >= 0.10)")
        print("                      -> Pairwise comparisons should be reviewed/revised.")


# 5. SAMPLE CASE (HARDCODED)
#    Case: Choosing the best meal/menu package
#    Criteria     : Harga (Price), Gizi (Nutrition), Rasa (Taste)
#    Alternatives : Menu A, Menu B, Menu C

def build_sample_case():
    """
    Builds the hardcoded sample AHP problem used to demonstrate the
    engine end-to-end. Returns all raw matrices + labels needed.
    """

    criteria_labels = ["Harga", "Gizi", "Rasa"]
    alternative_labels = ["Menu A", "Menu B", "Menu C"]

    # ------------------------------------------------------------
    # CRITERIA PAIRWISE MATRIX
    # Scale: 1 = equal, 3 = moderate, 5 = strong, 7 = very strong, 9 = extreme
    # Interpretation used here:
    #   Harga is moderately more important than Gizi (2)
    #   Harga is strongly more important than Rasa (4)
    #   Gizi is moderately-to-strongly more important than Rasa (3)
    # ------------------------------------------------------------
    criteria_matrix = np.array([
        # Harga   Gizi    Rasa
        [1,       2,      4],     # Harga
        [1 / 2,   1,      3],     # Gizi
        [1 / 4,   1 / 3,  1],     # Rasa
    ])

    # ------------------------------------------------------------
    # ALTERNATIVE PAIRWISE MATRICES (one per criterion)
    # Each matrix compares Menu A / B / C against each other,
    # judged specifically under that one criterion.
    # ------------------------------------------------------------

    # Under "Harga" (Price) -> cheaper menu wins comparisons
    matrix_harga = np.array([
        # A       B       C
        [1,       3,      5],   # Menu A
        [1 / 3,   1,      3],   # Menu B
        [1 / 5,   1 / 3,  1],   # Menu C
    ])

    # Under "Gizi" (Nutrition)
    matrix_gizi = np.array([
        # A       B       C
        [1,       1 / 2,  2],   # Menu A
        [2,       1,      3],   # Menu B
        [1 / 2,   1 / 3,  1],   # Menu C
    ])

    # Under "Rasa" (Taste)
    matrix_rasa = np.array([
        # A       B       C
        [1,       2,      1 / 2],  # Menu A
        [1 / 2,   1,      1 / 3],  # Menu B
        [2,       3,      1],      # Menu C
    ])

    return {
        "criteria_labels": criteria_labels,
        "alternative_labels": alternative_labels,
        "criteria_matrix": criteria_matrix,
        "alternative_matrices": {
            "Harga": matrix_harga,
            "Gizi": matrix_gizi,
            "Rasa": matrix_rasa,
        },
    }


# =====================================================================
# 6. MAIN DRIVER: RUN THE FULL AHP CASE END-TO-END
# =====================================================================

def main():
    case = build_sample_case()
    criteria_labels = case["criteria_labels"]
    alternative_labels = case["alternative_labels"]

    print_section("AHP DECISION SUPPORT SYSTEM - SAMPLE CASE")
    print(f"Criteria     : {criteria_labels}")
    print(f"Alternatives : {alternative_labels}")

    # ---------------------------------------------------------
    # STEP 1: Process the CRITERIA matrix
    # ---------------------------------------------------------
    criteria_result = run_ahp_pipeline(
        case["criteria_matrix"], criteria_labels, name="CRITERIA (Harga vs Gizi vs Rasa)"
    )
    print_pipeline_result(criteria_result)

    if not criteria_result["is_consistent"]:
        print("\n[WARNING] Criteria matrix is INCONSISTENT. "
              "Results below may be unreliable until this is fixed.")

    # ---------------------------------------------------------
    # STEP 2: Process each ALTERNATIVE matrix (one per criterion)
    # ---------------------------------------------------------
    alternative_results = {}
    for crit_name in criteria_labels:
        matrix = case["alternative_matrices"][crit_name]
        result = run_ahp_pipeline(
            matrix, alternative_labels, name=f"ALTERNATIVES under '{crit_name}'"
        )
        print_pipeline_result(result)
        alternative_results[crit_name] = result

        if not result["is_consistent"]:
            print(f"\n[WARNING] Alternative matrix under '{crit_name}' is INCONSISTENT. "
                  f"Consider revising the pairwise comparisons for this criterion.")

    # ---------------------------------------------------------
    # STEP 3: Build the alternative-weight matrix
    #   Shape = (num_alternatives, num_criteria)
    #   Column order MUST match criteria_labels order
    # ---------------------------------------------------------
    alt_weight_matrix = np.column_stack([
        alternative_results[crit]["weights"] for crit in criteria_labels
    ])

    # ---------------------------------------------------------
    # STEP 4: Synthesize final global ranking
    # ---------------------------------------------------------
    final_ranking = synthesize_final_ranking(
        criteria_weights=criteria_result["weights"],
        alternative_weight_matrix=alt_weight_matrix,
        alternative_names=alternative_labels,
        criteria_names=criteria_labels,
    )

    # ---------------------------------------------------------
    # STEP 5: Print final synthesis table + ranking
    # ---------------------------------------------------------
    print_section("FINAL SYNTHESIS: Alternative Scores per Criterion")
    header = "          " + "".join(f"{c:>12}" for c in criteria_labels) + f"{'Weight->':>12}"
    print(header)
    crit_w_row = "".join(f"{w:>12.4f}" for w in criteria_result["weights"])
    print(f"{'(weight)':<10}{crit_w_row}")
    print("-" * (10 + 12 * len(criteria_labels)))
    for i, alt in enumerate(alternative_labels):
        row = "".join(f"{alt_weight_matrix[i][j]:>12.4f}" for j in range(len(criteria_labels)))
        print(f"{alt:<10}{row}")

    print_section("FINAL RANKED ALTERNATIVES")
    print(f"{'Rank':<6}{'Alternative':<15}{'Global Score':>14}")
    print("-" * 35)
    for item in final_ranking:
        print(f"{item['rank']:<6}{item['alternative']:<15}{item['score']:>14.4f}")

    best = final_ranking[0]
    print(f"\n>> RECOMMENDATION: '{best['alternative']}' is the best choice "
          f"with a global score of {best['score']:.4f}.")


if __name__ == "__main__":
    main()