package PowerVisionAI.backend.smartsearch.controller;

import PowerVisionAI.backend.smartsearch.dto.ProductSearchResult;
import PowerVisionAI.backend.smartsearch.service.ProductSemanticSearchService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
public class ProductSemanticSearchController {

    private final ProductSemanticSearchService searchService;

    public ProductSemanticSearchController(
        ProductSemanticSearchService searchService
    ) {
        this.searchService = searchService;
    }

    @GetMapping("/semantic-search")
    public List<ProductSearchResult> search(
        @RequestParam("q") String query
    ) {
        return searchService.search(query);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String, String> handleInvalidQuery(
        IllegalArgumentException exception
    ) {
        return Map.of("message", exception.getMessage());
    }
}
