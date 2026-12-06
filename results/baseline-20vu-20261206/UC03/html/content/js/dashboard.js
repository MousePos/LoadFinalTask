/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 100.0, "KoPercent": 0.0};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9374448561849303, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/login"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_02_Получение_товара"], "isController": true}, {"data": [1.0, 500, 1500, "POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_07_Проверка_завершения"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_05_Очистка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "CHECK UC03 completion"], "isController": false}, {"data": [0.0070028011204481795, 500, 1500, "PACE_before_main_transaction"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_03_Добавление_в_корзину"], "isController": true}, {"data": [1.0, 500, 1500, "GET /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "DELETE /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_06_Logout"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_01_Логин"], "isController": true}, {"data": [1.0, 500, 1500, "GET /catalog/api/v1/products/{productId}"], "isController": false}, {"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/logout"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_04_Проверка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_Добавление_товара_в_корзину"], "isController": true}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 2835, 0, 0.0, 624.2878306878317, 0, 4738, 41.0, 4702.4, 4716.0, 4726.0, 4.717177347565288, 2.7068246590029865, 1.4562959134435394], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["POST /accountservice/accountrest/api/v1/login", 354, 0, 0.0, 43.745762711864415, 35, 93, 41.0, 52.5, 56.0, 67.24999999999994, 0.594837016337854, 0.5586738085616203, 0.18995283627195142], "isController": false}, {"data": ["_UC03_02_Получение_товара", 354, 0, 0.0, 41.34745762711864, 37, 54, 41.0, 44.0, 44.25, 46.44999999999999, 0.5949299864880309, 0.7810179337148839, 0.21721010397830018], "isController": true}, {"data": ["POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}", 354, 0, 0.0, 104.5282485875706, 95, 127, 104.5, 110.0, 113.0, 121.34999999999997, 0.594876000282314, 0.3693703793132711, 0.2979401630783657], "isController": false}, {"data": ["_UC03_07_Проверка_завершения", 354, 0, 0.0, 0.293785310734463, 0, 39, 0.0, 1.0, 1.0, 1.0, 0.5950289866521887, 0.01220274289032809, 0.0], "isController": true}, {"data": ["_UC03_05_Очистка_корзины", 354, 0, 0.0, 12.290960451977393, 11, 18, 12.0, 13.0, 14.0, 17.0, 0.5949959829367254, 0.2103403767803658, 0.2684454532390304], "isController": true}, {"data": ["CHECK UC03 completion", 354, 0, 0.0, 0.293785310734463, 0, 39, 0.0, 1.0, 1.0, 1.0, 0.5950289866521887, 0.01220274289032809, 0.0], "isController": false}, {"data": ["PACE_before_main_transaction", 357, 0, 0.0, 4673.829131652661, 1, 4738, 4713.0, 4726.0, 4729.0, 4735.26, 0.5940149252489622, 0.0034805562026306376, 0.0], "isController": false}, {"data": ["_UC03_03_Добавление_в_корзину", 354, 0, 0.0, 104.5282485875706, 95, 127, 104.5, 110.0, 113.0, 121.34999999999997, 0.594876000282314, 0.3693703793132711, 0.2979401630783657], "isController": true}, {"data": ["GET /order/api/v1/carts/{userId}", 354, 0, 0.0, 47.700564971751405, 42, 62, 47.0, 51.0, 53.0, 58.0, 0.5949499838657631, 0.39730459769028315, 0.21845819720070989], "isController": false}, {"data": ["DELETE /order/api/v1/carts/{userId}", 354, 0, 0.0, 12.290960451977393, 11, 18, 12.0, 13.0, 14.0, 17.0, 0.5949959829367254, 0.2103403767803658, 0.2684454532390304], "isController": false}, {"data": ["_UC03_06_Logout", 354, 0, 0.0, 36.24858757062151, 32, 48, 36.0, 40.0, 42.0, 44.44999999999999, 0.5949849825118115, 0.4014986551910759, 0.2788992105524116], "isController": true}, {"data": ["_UC03_01_Логин", 354, 0, 0.0, 43.74576271186442, 35, 93, 41.0, 52.5, 56.0, 67.24999999999994, 0.5947830470029823, 0.5586231203007519, 0.18993560192380393], "isController": true}, {"data": ["GET /catalog/api/v1/products/{productId}", 354, 0, 0.0, 41.34745762711864, 37, 54, 41.0, 44.0, 44.25, 46.44999999999999, 0.5949309863249903, 0.7810192462905045, 0.2172104690207335], "isController": false}, {"data": ["POST /accountservice/accountrest/api/v1/logout", 354, 0, 0.0, 36.24858757062151, 32, 48, 36.0, 40.0, 42.0, 44.44999999999999, 0.5949849825118115, 0.4014986551910759, 0.2788992105524116], "isController": false}, {"data": ["_UC03_04_Проверка_корзины", 354, 0, 0.0, 47.700564971751405, 42, 62, 47.0, 51.0, 53.0, 58.0, 0.5949499838657631, 0.39730459769028315, 0.21845819720070989], "isController": true}, {"data": ["_UC03_Добавление_товара_в_корзину", 354, 0, 0.0, 286.15536723163865, 260, 379, 284.5, 300.5, 308.0, 320.69999999999993, 0.5945562829819181, 2.728738380224621, 1.4699758524492694], "isController": true}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": []}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 2835, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
