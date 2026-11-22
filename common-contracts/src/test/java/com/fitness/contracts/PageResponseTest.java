package com.fitness.contracts;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class PageResponseTest {

    @Test
    void computesPaginationMetadata() {
        PageResponse<String> page = PageResponse.of(List.of("a", "b"), 1, 2, 5);

        assertThat(page.getContent()).containsExactly("a", "b");
        assertThat(page.getPage()).isEqualTo(1);
        assertThat(page.getSize()).isEqualTo(2);
        assertThat(page.getTotalElements()).isEqualTo(5);
        assertThat(page.getTotalPages()).isEqualTo(3);
        assertThat(page.isFirst()).isFalse();
        assertThat(page.isLast()).isFalse();
    }

    @Test
    void marksLastPage() {
        PageResponse<String> page = PageResponse.of(List.of("e"), 2, 2, 5);

        assertThat(page.isFirst()).isFalse();
        assertThat(page.isLast()).isTrue();
    }

    @Test
    void marksEmptyPageAsFirstAndLast() {
        PageResponse<String> page = PageResponse.of(List.of(), 0, 20, 0);

        assertThat(page.getTotalPages()).isZero();
        assertThat(page.isFirst()).isTrue();
        assertThat(page.isLast()).isTrue();
    }
}
