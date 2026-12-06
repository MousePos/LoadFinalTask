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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9952839347592305, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/login"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_02_Получение_товара"], "isController": true}, {"data": [1.0, 500, 1500, "POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_07_Проверка_завершения"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_05_Очистка_корзины"], "isController": true}, {"data": [1.0, 500, 1500, "CHECK UC03 completion"], "isController": false}, {"data": [0.9999850643725543, 500, 1500, "PACE_before_main_transaction"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_03_Добавление_в_корзину"], "isController": true}, {"data": [1.0, 500, 1500, "GET /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "DELETE /order/api/v1/carts/{userId}"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_06_Logout"], "isController": true}, {"data": [1.0, 500, 1500, "_UC03_01_Логин"], "isController": true}, {"data": [1.0, 500, 1500, "GET /catalog/api/v1/products/{productId}"], "isController": false}, {"data": [1.0, 500, 1500, "POST /accountservice/accountrest/api/v1/logout"], "isController": false}, {"data": [1.0, 500, 1500, "_UC03_04_Проверка_корзины"], "isController": true}, {"data": [0.9245601457717239, 500, 1500, "_UC03_Добавление_товара_в_корзину"], "isController": true}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 267814, 0, 0.0, 63.159125363125824, 0, 887, 55.0, 142.0, 156.0, 217.0, 46.98515957101529, 27.016958086785984, 14.521613744513129], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["POST /accountservice/accountrest/api/v1/login", 33477, 0, 0.0, 53.77913194133282, 31, 151, 54.0, 65.0, 69.0, 79.0, 5.874289468392332, 5.515218106926563, 1.875871734535442], "isController": false}, {"data": ["_UC03_02_Получение_товара", 33476, 0, 0.0, 63.28972995578889, 38, 187, 61.0, 78.0, 83.0, 95.0, 5.874513952233864, 7.7042412394705, 2.144809429703954], "isController": true}, {"data": ["POST /order/api/v1/carts/{userId}/product/{productId}/color/{color}", 33476, 0, 0.0, 163.41080176843136, 100, 491, 153.0, 214.0, 229.0, 252.0, 5.87441086551923, 3.6930663096324827, 2.9421771734758666], "isController": false}, {"data": ["_UC03_07_Проверка_завершения", 33474, 0, 0.0, 0.07369899026109822, 0, 25, 0.0, 0.0, 1.0, 1.0, 5.874407298908073, 0.12047124343463822, 0.0], "isController": true}, {"data": ["_UC03_05_Очистка_корзины", 33476, 0, 0.0, 18.218962839048995, 10, 346, 15.0, 29.0, 32.95000000000073, 38.0, 5.8746046715356135, 2.070114885123541, 2.6504564045404817], "isController": true}, {"data": ["CHECK UC03 completion", 33474, 0, 0.0, 0.07369899026109822, 0, 25, 0.0, 0.0, 1.0, 1.0, 5.874407298908073, 0.12047124343463822, 0.0], "isController": false}, {"data": ["PACE_before_main_transaction", 33477, 0, 0.0, 81.22510977686134, 0, 887, 98.0, 136.0, 143.0, 155.0, 5.873240326180016, 0.03441351753621103, 0.0], "isController": false}, {"data": ["_UC03_03_Добавление_в_корзину", 33476, 0, 0.0, 163.41080176843133, 100, 491, 153.0, 214.0, 229.0, 252.0, 5.87441086551923, 3.6930663096324827, 2.9421771734758666], "isController": true}, {"data": ["GET /order/api/v1/carts/{userId}", 33476, 0, 0.0, 73.13107898195733, 45, 199, 69.0, 94.0, 102.0, 115.0, 5.874525291993353, 3.9229525774137524, 2.1570522556538094], "isController": false}, {"data": ["DELETE /order/api/v1/carts/{userId}", 33476, 0, 0.0, 18.218962839049002, 10, 346, 15.0, 29.0, 32.95000000000073, 38.0, 5.874605702452871, 2.0701152484019705, 2.6504568696613537], "isController": false}, {"data": ["_UC03_06_Logout", 33476, 0, 0.0, 52.12122117337788, 30, 184, 51.0, 63.0, 67.0, 75.0, 5.874575805999312, 3.9608714486420356, 2.7537074090621774], "isController": true}, {"data": ["_UC03_01_Логин", 33477, 0, 0.0, 53.779131941332764, 31, 151, 54.0, 65.0, 69.0, 79.0, 5.874103934633683, 5.515043914090024, 1.8758124869386859], "isController": true}, {"data": ["GET /catalog/api/v1/products/{productId}", 33476, 0, 0.0, 63.28972995578893, 38, 187, 61.0, 78.0, 83.0, 95.0, 5.874514983119281, 7.70424259144447, 2.1448098060844996], "isController": false}, {"data": ["POST /accountservice/accountrest/api/v1/logout", 33476, 0, 0.0, 52.12119130123068, 30, 184, 51.0, 63.0, 67.0, 75.0, 5.874575805999312, 3.9608714486420356, 2.7537074090621774], "isController": false}, {"data": ["_UC03_04_Проверка_корзины", 33476, 0, 0.0, 73.13107898195734, 45, 199, 69.0, 94.0, 102.0, 115.0, 5.874525291993353, 3.9229525774137524, 2.1570522556538094], "isController": true}, {"data": ["_UC03_Добавление_товара_в_корзину", 33477, 0, 0.0, 424.01365116348387, 50, 873, 401.0, 522.0, 539.0, 562.0, 5.874103934633683, 26.984600189776177, 14.522732119126816], "isController": true}]}, function(index, item){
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
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 267814, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
