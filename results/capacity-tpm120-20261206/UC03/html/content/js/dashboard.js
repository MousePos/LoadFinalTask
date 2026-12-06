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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9906132905100559, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/login"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_02_Получение_товара"], "isController": true}, {"data": [1.0, 500, 1500, "POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_07_Проверка_завершения"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_05_Очистка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "CHECK UC03 completion"], "isController": false}, {"data": [0.9996943765281173, 500, 1500, "PACE_before_main_transaction"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_03_Добавление_в_корзину"], "isController": true}, {"data": [1.0, 500, 1500, "GET /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "DELETE /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_06_Logout"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_01_Логин"], "isController": true}, {"data": [1.0, 500, 1500, "GET /catalog/api/v1/products/{productId}"], "isController": false}, {"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/logout"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_04_Проверка_корзины"], "isController": true}, {"data": [0.8502444987775061, 500, 1500, "_UC03_Добавление_товара_в_корзину"], "isController": true}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 13083, 0, 0.0, 66.19521516471765, 0, 800, 50.0, 147.60000000000036, 197.0, 274.0, 43.61058147441966, 25.098785171302286, 13.488959149663662], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["POST /accountservice/accountrest/api/v1/login", 1636, 0, 0.0, 58.91748166259165, 30, 139, 56.0, 87.0, 95.0, 113.0, 5.475270918814718, 5.1368577182578194, 1.7484507719261841], "isController": false}, {"data": ["_UC03_02_Получение_товара", 1636, 0, 0.0, 74.95721271393637, 39, 191, 61.0, 119.0, 130.0, 156.0, 5.476260611091771, 7.182093772176177, 1.9994027338205953], "isController": true}, {"data": ["POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}", 1636, 0, 0.0, 187.12041564792142, 99, 405, 184.0, 265.29999999999995, 296.14999999999986, 345.0, 5.474904456893493, 3.4375674532658675, 2.7420831043059657], "isController": false}, {"data": ["_UC03_07_Проверка_завершения", 1633, 0, 0.0, 0.14758113900796047, 0, 24, 0.0, 1.0, 1.0, 1.0, 5.474042712953, 0.11226064157423143, 0.0], "isController": true}, {"data": ["_UC03_05_Очистка_корзины", 1633, 0, 0.0, 21.26148193508882, 10, 73, 18.0, 36.0, 44.0, 57.0, 5.47373078495914, 1.9289739541084825, 2.469593381495237], "isController": true}, {"data": ["CHECK UC03 completion", 1633, 0, 0.0, 0.14758113900796047, 0, 24, 0.0, 1.0, 1.0, 1.0, 5.474042712953, 0.11226064157423143, 0.0], "isController": false}, {"data": ["PACE_before_main_transaction", 1636, 0, 0.0, 43.14731051344737, 0, 800, 38.0, 99.0, 123.0, 199.51999999999953, 5.457754114165807, 0.03197902801269028, 0.0], "isController": false}, {"data": ["_UC03_03_Добавление_в_корзину", 1636, 0, 0.0, 187.12041564792142, 99, 405, 184.0, 265.29999999999995, 296.14999999999986, 345.0, 5.474904456893493, 3.4375674532658675, 2.7420831043059657], "isController": true}, {"data": ["GET /order/api/v1/carts/{userId}", 1634, 0, 0.0, 88.1101591187271, 45, 263, 83.0, 132.0, 145.25, 181.0, 5.4698588682681235, 3.6526323434278005, 2.0084638031922015], "isController": false}, {"data": ["DELETE /order/api/v1/carts/{userId}", 1633, 0, 0.0, 21.26148193508882, 10, 73, 18.0, 36.0, 44.0, 57.0, 5.473712437360685, 1.9289674883101213, 2.4695851035748406], "isController": false}, {"data": ["_UC03_06_Logout", 1633, 0, 0.0, 55.38150642988358, 30, 134, 50.0, 83.0, 91.0, 106.66000000000008, 5.473345511219856, 3.690496639908833, 2.5656307083843073], "isController": true}, {"data": ["_UC03_01_Логин", 1636, 0, 0.0, 58.91748166259163, 30, 139, 56.0, 87.0, 95.0, 113.0, 5.471736607456412, 5.133541854102632, 1.7473221392951628], "isController": true}, {"data": ["GET /catalog/api/v1/products/{productId}", 1636, 0, 0.0, 74.9572127139364, 39, 191, 61.0, 119.0, 130.0, 156.0, 5.476278942100735, 7.182117813220728, 1.9994094265388644], "isController": false}, {"data": ["POST /accountservice/accountrest/api/v1/logout", 1633, 0, 0.0, 55.38150642988357, 30, 134, 50.0, 83.0, 91.0, 106.66000000000008, 5.473345511219856, 3.690496639908833, 2.5656307083843073], "isController": false}, {"data": ["_UC03_04_Проверка_корзины", 1634, 0, 0.0, 88.11015911872708, 45, 263, 83.0, 132.0, 145.25, 181.0, 5.469840557830007, 3.652620116183899, 2.0084570798282058], "isController": true}, {"data": ["_UC03_Добавление_товара_в_корзину", 1636, 0, 0.0, 485.6479217603911, 195, 801, 461.0, 628.3, 681.1499999999999, 753.2599999999998, 5.468024091392207, 25.097049802970645, 13.50743581087856], "isController": true}]}, function(index, item){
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
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 13083, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
